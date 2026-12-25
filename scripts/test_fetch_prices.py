"""Run with: python -m unittest discover scripts"""

import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from fetch_prices import clean

SCRIPT = Path(__file__).with_name("fetch_prices.py")


def row(**changes):
    base = {
        "state": "Punjab", "market": "Khanna", "commodity": "Wheat",
        "arrival_date": "10/01/2026", "min_price": "2300", "max_price": "2500", "modal_price": "2400",
    }
    return {**base, **changes}


class CleanTest(unittest.TestCase):
    def test_reads_different_column_styles(self):
        other = {"State": "Punjab", "Market": "Khanna", "Commodity": "Maize", "Arrival_Date": "10/01/2026",
                 "Min_x0020_Price": "2000", "Max_x0020_Price": "2,200", "Modal_x0020_Price": "2100.4"}
        maize, wheat = clean([row(), other])
        self.assertEqual((maize["max"], maize["modal"]), (2200, 2100))
        self.assertEqual(wheat["market"], "Khanna")

    def test_keeps_the_latest_day(self):
        # Text order would wrongly put 31/12/2025 after 10/01/2026.
        prices = clean([row(), row(arrival_date="31/12/2025", modal_price="2350")])
        self.assertEqual([p["modal"] for p in prices], [2400])

    def test_drops_unusable_rows(self):
        self.assertEqual(clean([row(modal_price="NR"), row(modal_price="9999"), row(market="")]), [])


class CommandTest(unittest.TestCase):
    def run_script(self, text):
        folder = Path(tempfile.mkdtemp())
        (folder / "in.csv").write_text(text, encoding="utf-8")
        output = folder / "out.json"
        result = subprocess.run(
            [sys.executable, SCRIPT, "--csv", folder / "in.csv", "--output", output], capture_output=True
        )
        return result.returncode, output

    def test_writes_a_file_marked_as_real(self):
        code, output = self.run_script(
            "State,Market,Commodity,Arrival_Date,Min Price,Max Price,Modal Price\n"
            "Punjab,Khanna,Wheat,10/01/2026,2300,2500,2400\n"
        )
        self.assertEqual(code, 0)
        self.assertIs(json.loads(output.read_text(encoding="utf-8"))["sample"], False)

    def test_does_not_overwrite_when_empty(self):
        code, output = self.run_script("State,Market\n")
        self.assertNotEqual(code, 0)
        self.assertFalse(output.exists())


if __name__ == "__main__":
    unittest.main()
