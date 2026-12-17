"""Export the full voter name list for review in tools/voter_names.tsv.

Usage:
  python tools/export_voter_names.py              # skip if voter_names.tsv already exists
  python tools/export_voter_names.py --force      # overwrite from roll.sqlite
"""

from __future__ import annotations

import argparse
import sqlite3
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DB = ROOT / "assets" / "roll.sqlite"
OUT = ROOT / "tools" / "voter_names.tsv"


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--force", action="store_true", help="Overwrite voter_names.tsv from the roll")
    parser.add_argument("-o", "--output", type=Path, default=OUT)
    args = parser.parse_args()
    if args.output.exists() and not args.force:
        raise SystemExit(
            f"{args.output.name} already exists. Edit it in place, or run with --force to rebuild from the roll."
        )
    if not DB.exists():
        raise SystemExit(f"Missing {DB} — run: npm run extract:roll")
    conn = sqlite3.connect(DB)
    rows = conn.execute(
        """
        SELECT id, ward, epic, name_te, name_en, relation_name_te, relation_name_en,
               COALESCE(alive, 1) AS alive
        FROM voters ORDER BY id
        """
    ).fetchall()
    conn.close()
    lines = [
        "# Full roll: edit names here, then npm run apply:corrections && npm run build:apk:local",
        "id\tward\tepic\tname_te\tname_en\trelation_name_te\trelation_name_en\talive",
    ]
    for row in rows:
        lines.append("\t".join(str(c or "") for c in row))
    args.output.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print("wrote", args.output, "voters", len(rows))


if __name__ == "__main__":
    main()
