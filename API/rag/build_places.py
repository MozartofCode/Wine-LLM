"""Generate rag/places.json: wine place name -> country, from the dataset itself.

Only places with enough wines to search are kept. Run after changing
wine_metadata.csv (scripts/ingest.py calls it too).
"""
from __future__ import annotations

import csv
import json
import os
from collections import Counter, defaultdict

_HERE = os.path.dirname(os.path.abspath(__file__))
CSV_PATH = os.path.join(_HERE, "..", "wine_metadata.csv")
PLACES_PATH = os.path.join(_HERE, "places.json")
MIN_WINES = 40
# Labels that are grape/style names, catch-alls, or everyday words.
SKIP = {"Port", "America", "Coastal Region", "Vin de France", "Vin Mousseux", "Vino Spumante", "High Valley", "Central Valley"}


def build() -> dict[str, str]:
    countries: dict[str, Counter] = defaultdict(Counter)
    with open(CSV_PATH, newline="", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            for field in ("province", "region_1", "region_2"):
                if row[field]:
                    countries[row[field]][row["country"]] += 1
    country_names = {c for counter in countries.values() for c in counter}
    return {
        name: counter.most_common(1)[0][0]
        for name, counter in sorted(countries.items())
        if sum(counter.values()) >= MIN_WINES
        and name not in SKIP
        and name not in country_names
        and "Other" not in name
    }


if __name__ == "__main__":
    places = build()
    with open(PLACES_PATH, "w", encoding="utf-8") as f:
        json.dump(places, f, indent=1, ensure_ascii=False)
    print(f"Wrote {len(places)} places to {PLACES_PATH}")
