"""Write tools/voter_names.tsv names into assets/roll.sqlite (all staff get the same APK).

Optional column alive: 1/0, yes/no, alive/dead (empty = living).
"""

from __future__ import annotations

import csv
import sqlite3
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from phonetics import clean_telugu, display_name, loose_key

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_TSV = ROOT / "tools" / "voter_names.tsv"
DEFAULT_DB = ROOT / "assets" / "roll.sqlite"

NAME_FIELDS = ("name_te", "name_en", "relation_name_te", "relation_name_en")


def parse_alive(raw: str | None) -> int:
    if raw is None or not str(raw).strip():
        return 1
    v = str(raw).strip().lower()
    if v in ("0", "no", "n", "dead", "d", "deceased", "false", "మరణించారు", "మరణం"):
        return 0
    return 1


def ensure_alive_column(conn: sqlite3.Connection) -> None:
    cols = {row[1] for row in conn.execute("PRAGMA table_info(voters)")}
    if "alive" not in cols:
        conn.execute("ALTER TABLE voters ADD COLUMN alive INTEGER NOT NULL DEFAULT 1")


def read_rows(path: Path) -> tuple[dict[int, dict[str, str | int]], bool]:
    if not path.exists():
        return {}, False
    lines = [
        line
        for line in path.read_text(encoding="utf-8").splitlines()
        if line.strip() and not line.strip().startswith("#")
    ]
    if not lines:
        return {}, False
    reader = csv.DictReader(lines, delimiter="\t")
    if not reader.fieldnames or "id" not in reader.fieldnames:
        raise SystemExit(f"{path}: need header with id, name_te, name_en, relation_name_te, relation_name_en")
    has_alive = "alive" in reader.fieldnames
    rows: dict[int, dict[str, str | int]] = {}
    for row in reader:
        raw_id = (row.get("id") or "").strip()
        if not raw_id:
            continue
        try:
            vid = int(raw_id)
        except ValueError:
            continue
        record: dict[str, str | int] = {}
        for key in NAME_FIELDS:
            val = (row.get(key) or "").strip()
            if key.endswith("_te"):
                val = clean_telugu(val)
            record[key] = val
        if has_alive:
            record["alive"] = parse_alive(row.get("alive"))
        rows[vid] = record
    return rows, has_alive


def apply(db_path: Path, rows: dict[int, dict[str, str | int]], has_alive: bool) -> tuple[int, list[str]]:
    if not rows:
        print("No rows in TSV (or file missing).")
        return 0, []
    if not db_path.exists():
        raise SystemExit(f"Missing database: {db_path}")
    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    ensure_alive_column(conn)
    warnings: list[str] = []
    changed = 0
    for vid, record in sorted(rows.items()):
        existing = conn.execute(
            "SELECT id, name_te, name_en, relation_name_te, relation_name_en, COALESCE(alive,1) AS alive FROM voters WHERE id = ?",
            (vid,),
        ).fetchone()
        if not existing:
            warnings.append(f"id {vid}: not in roll — skipped")
            continue
        name_te = (record.get("name_te") or existing["name_te"]) or ""
        name_en = (record.get("name_en") or existing["name_en"]) or display_name(name_te)
        rel_te = (record.get("relation_name_te") or existing["relation_name_te"]) or ""
        rel_en = (record.get("relation_name_en") or existing["relation_name_en"]) or display_name(rel_te)
        alive = int(record["alive"]) if has_alive and "alive" in record else int(existing["alive"])
        same = (
            name_te == existing["name_te"]
            and name_en == existing["name_en"]
            and rel_te == existing["relation_name_te"]
            and rel_en == existing["relation_name_en"]
            and alive == int(existing["alive"])
        )
        if same:
            continue
        conn.execute(
            """
            UPDATE voters SET
              name_te = ?, name_en = ?, relation_name_te = ?, relation_name_en = ?,
              name_key = ?, relation_key = ?, alive = ?
            WHERE id = ?
            """,
            (name_te, name_en, rel_te, rel_en, loose_key(name_te), loose_key(rel_te), alive, vid),
        )
        changed += 1
    conn.commit()
    conn.close()
    return changed, warnings


def main() -> None:
    tsv = Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_TSV
    db = Path(sys.argv[2]) if len(sys.argv) > 2 else DEFAULT_DB
    rows, has_alive = read_rows(tsv)
    changed, warnings = apply(db, rows, has_alive)
    print(f"synced {len(rows)} row(s) from {tsv.name} → {db.name} ({changed} change(s))")
    if has_alive:
        print("alive column: applied")
    for w in warnings:
        print("warn:", w)


if __name__ == "__main__":
    main()
