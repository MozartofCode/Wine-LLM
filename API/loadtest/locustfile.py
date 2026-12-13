"""Visitors for the load test. Run it with loadtest/run.py, not directly.

Never calls chat, the winemaking simulator (paid AI), or the map and location
search (free services run by other people). The mix and the pauses are guesses
until there are real visitors to copy.
"""
import itertools
import json
import os
import random
import time

from locust import HttpUser, between, events, task

GRAPES = ["Pinot Noir", "Chardonnay", "Malbec", "Riesling", "Merlot", "Syrah", "Nebbiolo", "Zinfandel", "Gamay", "Viognier"]
COUNTRIES = ["US", "France", "Italy", "Spain", "Portugal", "Chile", "Argentina", "Austria", "Australia", "Germany"]
NAMES = ["ridge", "chateau margaux", "antinori", "penfolds", "barolo", "reserva", "tignanello", "cloudy bay", "guigal"]
PRICES = [(None, 20), (None, 30), (15, 45), (20, 60), (50, None)]
WINES = 111_567
visitor_numbers = itertools.count(1)


class Visitor(HttpUser):
    wait_time = between(3, 10)

    def on_start(self):
        # One address each, as behind a hosting proxy, so the per-visitor limits stay on.
        n = next(visitor_numbers)
        self.client.headers["X-Forwarded-For"] = f"10.{n >> 16 & 255}.{n >> 8 & 255}.{n & 255}"

    def get(self, path, name, **params):
        params = {k: v for k, v in params.items() if v is not None}
        return self.client.get(path, params=params, name=name, timeout=30)

    @task(6)
    def explore(self):
        self.get("/api/wines/filters", "filter options")
        self.get("/api/wines", "explorer: no filter")
        low, high = random.choice(PRICES)
        country, grape = random.choice(COUNTRIES), random.choice(GRAPES)
        for params, name in (
            ({"country": country}, "explorer: country"),
            ({"country": country, "price_min": low, "price_max": high}, "explorer: country + price"),
            ({"country": country, "price_min": low, "price_max": high, "page": 2}, "explorer: country + price"),
            ({"country": country, "variety": grape}, "explorer: country + grape"),
        ):
            time.sleep(random.uniform(2, 6))
            self.get("/api/wines", name, **params)

    @task(4)
    def wine_page(self):
        self.get(f"/api/wines/{random.randint(1, WINES)}", "wine page")

    @task(2)
    def search_by_name(self):
        self.get("/api/wines", "explorer: name", q=random.choice(NAMES))

    @task(2)
    def practice(self):
        self.get("/api/practice/note", "practice note", grape=random.choice(GRAPES[:7]))

    @task(1)
    def higher_or_lower(self):
        self.get("/api/play/random-wines", "higher or lower", count=12)

    @task(1)
    def grape_match(self):
        self.get("/api/play/grape-match", "grape match")

    @task(1)
    def daily(self):
        self.get("/api/daily/blind", "daily blind guess")
        self.get("/api/wines/of-the-day", "wine of the day")


@events.init.add_listener
def stop_if_struggling(environment, **_kwargs):
    recent = []

    @environment.events.request.add_listener
    def watch(exception, response, **_kw):
        recent.append(exception is not None or (response is not None and response.status_code >= 500))
        del recent[:-60]
        if len(recent) == 60 and sum(recent) > 30:
            print("STOPPING: more than half of the last 60 requests failed")
            environment.runner.quit()


@events.quitting.add_listener
def save(environment, **_kwargs):
    def row(s):
        return {"requests": s.num_requests, "failed": s.num_failures,
                **{f"p{p}": round(s.get_response_time_percentile(p / 100) or 0) for p in (50, 95, 99)},
                "max": round(s.max_response_time)}

    stats = environment.stats
    out = {"requests_per_second": round(stats.total.total_rps, 1), "all": row(stats.total),
           "by_request": {s.name: row(s) for s in sorted(stats.entries.values(), key=lambda s: s.name)},
           "failures": [{"request": e.name, "error": str(e.error)[:160], "times": e.occurrences} for e in stats.errors.values()]}
    with open(os.environ["LOAD_OUT"], "w") as f:
        json.dump(out, f)
