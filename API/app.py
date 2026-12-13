from dotenv import load_dotenv

load_dotenv()

import hmac  # noqa: E402
import logging  # noqa: E402
import os  # noqa: E402

from flask import Flask, jsonify, request  # noqa: E402
from flask_cors import CORS  # noqa: E402
from flask_limiter import Limiter  # noqa: E402
from flask_limiter.util import get_remote_address  # noqa: E402
from werkzeug.middleware.proxy_fix import ProxyFix  # noqa: E402

from games.blind import (  # noqa: E402
    PRACTICE_VARIETIES,
    get_daily_blind,
    get_grape_match_round,
    get_practice_note,
    get_random_wines,
)
from places.communities import (  # noqa: E402
    KINDS,
    PRICE_TIERS,
    VIBES,
    ValidationError,
    clean_submission,
    list_communities,
    submit_community,
    verify_turnstile,
)
from places.nominatim import geocode  # noqa: E402
from places.overpass import ALL_TYPES, find_places  # noqa: E402

from rag.chat import BadRequest, answer, clean_messages, clean_shown_ids  # noqa: E402
from rag.retriever import (  # noqa: E402
    get_filter_options,
    get_similar_wines,
    get_wine,
    get_wine_of_the_day,
    get_wines_by_ids,
    list_wines,
    search_wines,
)

app = Flask(__name__)

# Only the site itself may call the API from a browser. Server-side requests
# (Next.js rendering) aren't subject to CORS. Comma-separated list, e.g.
# CORS_ORIGINS=https://pourdecisions.example,https://www.pourdecisions.example
CORS_ORIGINS = [
    o.strip()
    for o in (os.getenv("CORS_ORIGINS") or "http://localhost:3000,http://127.0.0.1:3000").split(",")
    if o.strip()
]
CORS(app, origins=CORS_ORIGINS)
log = logging.getLogger(__name__)

# Behind a hosting proxy the visitor's address arrives in X-Forwarded-For.
# TRUST_PROXY is how many proxies stand in front: too low and visitors share one
# limit, too high and anyone can fake an address. /api/health shows the result.
PROXIES = int(os.getenv("TRUST_PROXY") or 0)
if PROXIES:
    app.wsgi_app = ProxyFix(app.wsgi_app, x_for=PROXIES)


def default_limit() -> str:
    """The website's server loads pages for many visitors from one address, so it
    gets more room. SITE_KEY is a secret only the two servers know."""
    key = os.getenv("SITE_KEY") or ""
    sent = request.headers.get("X-Site-Key", "")
    if key and hmac.compare_digest(sent.encode(), key.encode()):
        return "1200 per minute"
    return "120 per minute"


limiter = Limiter(
    get_remote_address,
    app=app,
    default_limits=[default_limit],
    storage_uri=os.getenv("RATELIMIT_STORAGE_URI", "memory://"),
)

GENERIC_ERROR = "Something went wrong on our side. Please try again in a moment."

# Chat and the simulator call paid/limited AI services, so on top of the
# per-visitor limits there is one daily budget shared by everybody.
ai_budget = limiter.shared_limit(
    lambda: os.getenv("AI_DAILY_LIMIT") or "1000 per day",
    scope="ai-budget",
    key_func=lambda: "everyone",
    error_message="The sommelier has poured enough for today. Please come back tomorrow.",
)


@app.errorhandler(429)
def rate_limited(e):
    # Our own messages end with a full stop; the default is just "10 per 1 minute".
    custom = e.description if str(e.description).endswith(".") else None
    return jsonify({"error": custom or "You're going a bit fast. Take a sip and try again in a minute."}), 429


@app.errorhandler(500)
def server_error(_e):
    return jsonify({"error": GENERIC_ERROR}), 500


def json_body() -> dict:
    """What was sent, or nothing if it isn't a JSON object: bad input is the sender's error, not ours."""
    data = request.get_json(silent=True)
    return data if isinstance(data, dict) else {}


@app.route("/api/health", methods=["GET"])
@limiter.exempt
def health():
    """For the host's health check. Leaves the database out: restarting the API
    would not repair it. Visitors see their own address, to check TRUST_PROXY."""
    return jsonify({"ok": True, "your_address": request.remote_addr})


@app.route("/api/chat", methods=["POST"])
@limiter.limit("10 per minute;100 per day")
@ai_budget
def chat():
    data = json_body()
    try:
        messages = clean_messages(data.get("messages"))
    except BadRequest as e:
        return jsonify({"error": str(e)}), 400
    try:
        return jsonify(answer(messages, clean_shown_ids(data.get("shown_ids"))))
    except Exception as e:
        log.exception("request failed: %s", e)
        return jsonify({"error": GENERIC_ERROR}), 500


def _list_param(name):
    """Repeated parameters (?variety=A&variety=B): some grape names contain commas."""
    return [v for v in request.args.getlist(name) if v][:20] or None


@app.route("/api/wines", methods=["GET"])
def wines():
    try:
        # Skipping very far into the list times out; the Explorer stops at the same page.
        page = min(max(request.args.get("page", 1, type=int), 1), 100)
        page_size = min(max(request.args.get("page_size", 24, type=int), 1), 100)
        price_min = request.args.get("price_min", type=float)
        price_max = request.args.get("price_max", type=float)

        result = list_wines(
            variety=_list_param("variety"),
            country=_list_param("country"),
            price_min=price_min,
            price_max=price_max,
            sort=request.args.get("sort", "points_desc"),
            page=page,
            page_size=page_size,
            q=request.args.get("q", "")[:100],
        )
        return jsonify(result)
    except Exception as e:
        log.exception("request failed: %s", e)
        return jsonify({"error": GENERIC_ERROR}), 500


@app.route("/api/wines/filters", methods=["GET"])
def wine_filters():
    return jsonify(get_filter_options())


@app.route("/api/wines/<int:wine_id>", methods=["GET"])
def wine_detail(wine_id):
    wine = get_wine(wine_id)
    if wine is None:
        return jsonify({"error": "Wine not found"}), 404
    try:
        similar = get_similar_wines(wine_id)
    except Exception as e:  # the wine itself is worth showing without them
        log.exception("similar wines failed: %s", e)
        similar = []
    return jsonify({"wine": wine, "similar": similar})


@app.route("/api/wines/batch", methods=["GET"])
def wines_batch():
    raw = request.args.get("ids", "")
    try:
        ids = [int(x) for x in raw.split(",") if x.strip()]
    except ValueError:
        return jsonify({"error": "ids must be a comma-separated list of integers"}), 400
    ids = ids[:5]
    return jsonify({"wines": get_wines_by_ids(ids)})


@app.route("/api/wines/of-the-day", methods=["GET"])
def wine_of_the_day():
    wine = get_wine_of_the_day()
    if wine is None:
        return jsonify({"error": "No wines available"}), 404
    return jsonify({"wine": wine})


@app.route("/api/daily/blind", methods=["GET"])
def daily_blind():
    try:
        puzzle = get_daily_blind()
    except Exception as e:
        log.exception("daily blind failed: %s", e)
        return jsonify({"error": GENERIC_ERROR}), 500
    if puzzle is None:
        return jsonify({"error": "No puzzle available"}), 404
    return jsonify(puzzle)


@app.route("/api/play/random-wines", methods=["GET"])
@limiter.limit("30 per minute")
def play_random_wines():
    count = min(max(request.args.get("count", 10, type=int), 2), 20)
    try:
        return jsonify({"wines": get_random_wines(count)})
    except Exception as e:
        log.exception("random wines failed: %s", e)
        return jsonify({"error": GENERIC_ERROR}), 500


@app.route("/api/play/grape-match", methods=["GET"])
@limiter.limit("30 per minute")
def play_grape_match():
    try:
        return jsonify({"rounds": get_grape_match_round(4)})
    except Exception as e:
        log.exception("grape match failed: %s", e)
        return jsonify({"error": GENERIC_ERROR}), 500


@app.route("/api/practice/note", methods=["GET"])
@limiter.limit("30 per minute")
def practice_note():
    """A real tasting note for one of the course grapes, with the grape hidden."""
    grape = request.args.get("grape", "")
    if grape not in PRACTICE_VARIETIES:
        return jsonify({"error": "grape must be one of the course grapes"}), 400
    # A batch can contain no fair note, so try a second one before giving up.
    puzzle = get_practice_note(grape) or get_practice_note(grape)
    if puzzle is None:
        return jsonify({"error": "No note available"}), 404
    return jsonify(puzzle)


@app.route("/api/simulate", methods=["POST"])
@limiter.limit("20 per minute;100 per day")
@ai_budget
def simulate():
    """Winemaking simulator: find the real wine closest to a described style."""
    description = str(json_body().get("description", ""))[:600]
    if len(description) < 20:
        return jsonify({"error": "description is too short"}), 400
    try:
        return jsonify({"wines": search_wines(description, top_k=3)})
    except Exception as e:
        log.exception("simulate failed: %s", e)
        return jsonify({"error": GENERIC_ERROR}), 500


@app.route("/api/places", methods=["GET"])
@limiter.limit("30 per minute")
def places():
    lat = request.args.get("lat", type=float)
    lng = request.args.get("lng", type=float)
    if lat is None or lng is None or not (-90 <= lat <= 90 and -180 <= lng <= 180):
        return jsonify({"error": "lat and lng are required"}), 400
    radius = request.args.get("radius", 3000, type=int)
    types = [t for t in (request.args.get("types", "").split(",") if request.args.get("types") else ALL_TYPES) if t in ALL_TYPES]
    try:
        return jsonify(find_places(lat, lng, radius, types))
    except Exception as e:
        log.exception("places failed: %s", e)
        return jsonify({"error": "The map data service is busy right now. Please try again in a minute."}), 503


@app.route("/api/geocode", methods=["GET"])
@limiter.limit("20 per minute")
def geocode_route():
    q = request.args.get("q", "")
    if len(q.strip()) < 2:
        return jsonify({"results": []})
    try:
        return jsonify({"results": geocode(q)})
    except Exception as e:
        log.exception("geocode failed: %s", e)
        return jsonify({"error": "Location search is busy right now. Please try again."}), 503


@app.route("/api/communities", methods=["GET"])
def communities():
    lat = request.args.get("lat", type=float)
    lng = request.args.get("lng", type=float)
    radius = min(max(request.args.get("radius_km", 40, type=float), 1), 200)
    try:
        return jsonify({"communities": list_communities(lat, lng, radius)})
    except Exception as e:
        log.exception("communities failed: %s", e)
        return jsonify({"error": GENERIC_ERROR}), 500


@app.route("/api/communities/options", methods=["GET"])
def community_options():
    return jsonify({"kinds": KINDS, "vibes": VIBES, "price_tiers": PRICE_TIERS})


@app.route("/api/communities", methods=["POST"])
@limiter.limit("5 per hour")
def submit_community_route():
    data = json_body()
    # Honeypot: real people never see or fill this field.
    if data.get("website_confirm"):
        return jsonify({"ok": True}), 201
    if not verify_turnstile(data.get("turnstile_token"), request.remote_addr):
        return jsonify({"error": "Please complete the human check and try again."}), 400
    try:
        row = clean_submission(data)
    except ValidationError as e:
        return jsonify({"error": str(e)}), 400
    try:
        submit_community(row)
    except Exception as e:
        log.exception("community submit failed: %s", e)
        return jsonify({"error": GENERIC_ERROR}), 500
    return jsonify({"ok": True}), 201


if __name__ == "__main__":
    # The debugger can run code from the browser, so it is opt-in and local only.
    app.run(debug=os.getenv("FLASK_DEBUG") == "1", port=5001)
