#!/usr/bin/env python3
"""Turn Agmarknet mandi prices into public/data/prices.json for the app.

From a CSV downloaded from data.gov.in:
    python scripts/fetch_prices.py --csv prices.csv

From the data.gov.in API, with DATA_GOV_KEY and DATA_GOV_RESOURCE set:
    python scripts/fetch_prices.py

Uses only the Python standard library.
"""

import argparse
import csv
import json
import os
import sys
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

OUTPUT = Path(__file__).resolve().parent.parent / "public" / "data" / "prices.json"
API = "https://api.data.gov.in/resource/"
PAGE = 1000
MAX_PAGES = 40


def find(row, *names):
    """Read a column whatever its style: 'Modal Price', 'modal_price', 'Modal_x0020_Price'."""
    simple = {
        str(key).lower().replace("_x0020_", "").replace("_", "").replace(" ", ""): value
        for key, value in row.items()
    }
    for name in names:
        value = simple.get(name)
        if value not in (None, ""):
            return str(value).strip()
    return ""


def number(value):
    try:
        return round(float(value.replace(",", "")))
    except ValueError:
        return 0


def clean(rows):
    """Keep usable rows, one per commodity and market with the latest date."""
    latest = {}
    for row in rows:
        price = {
            "commodity": find(row, "commodity"),
            "market": find(row, "market", "marketname"),
            "state": find(row, "state", "statename"),
            "date": find(row, "arrivaldate", "pricedate", "date"),
            "min": number(find(row, "minprice", "minprice(rs./quintal)")),
            "max": number(find(row, "maxprice", "maxprice(rs./quintal)")),
            "modal": number(find(row, "modalprice", "modalprice(rs./quintal)")),
        }
        if not price["commodity"] or not price["market"] or price["modal"] <= 0:
            continue
        price["min"] = price["min"] or price["modal"]
        price["max"] = price["max"] or price["modal"]
        if not price["min"] <= price["modal"] <= price["max"]:
            continue  # a typing error at the mandi
        key = (price["commodity"], price["market"], price["state"])
        if key not in latest or day(price["date"]) >= day(latest[key]["date"]):
            latest[key] = price
    return sorted(latest.values(), key=lambda p: (p["commodity"], p["state"], p["market"]))


def day(text):
    for style in ("%d/%m/%Y", "%Y-%m-%d", "%d-%m-%Y", "%d %b %Y"):
        try:
            return datetime.strptime(text, style)
        except ValueError:
            pass
    return datetime.min


def from_api(key, resource):
    rows = []
    for _ in range(MAX_PAGES):
        query = urllib.parse.urlencode(
            {"api-key": key, "format": "json", "limit": PAGE, "offset": len(rows)}
        )
        url = API + urllib.parse.quote(resource, safe="") + "?" + query
        with urllib.request.urlopen(url, timeout=60) as response:
            page = json.load(response).get("records", [])
        rows += page
        # A demo key returns fewer rows than asked for, so stop only when empty.
        if not page:
            break
    return rows


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--csv", type=Path, help="CSV file downloaded from data.gov.in")
    parser.add_argument("--output", type=Path, default=OUTPUT)
    args = parser.parse_args()

    if args.csv:
        with args.csv.open(encoding="utf-8-sig", newline="") as file:
            rows = list(csv.DictReader(file))
    else:
        key, resource = os.environ.get("DATA_GOV_KEY"), os.environ.get("DATA_GOV_RESOURCE")
        if not key or not resource:
            sys.exit("Set DATA_GOV_KEY and DATA_GOV_RESOURCE, or pass --csv.")
        try:
            rows = from_api(key, resource)
        except OSError as error:
            # The URL holds the key, so print only the kind of failure.
            sys.exit(f"data.gov.in did not answer: {type(error).__name__} {getattr(error, 'code', '')}")

    prices = clean(rows)
    if not prices:
        sys.exit("No usable prices found. The old file was kept.")
    data = {"sample": False, "updated": datetime.now(timezone.utc).isoformat(timespec="seconds"), "rows": prices}
    args.output.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"Wrote {len(prices)} prices to {args.output}")


if __name__ == "__main__":
    main()
