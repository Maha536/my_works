"""Read-only audit: tools/voter_names.tsv vs assets/roll.sqlite."""
from __future__ import annotations

import csv
import re
import sqlite3
from collections import defaultdict
from difflib import SequenceMatcher
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TSV = ROOT / "tools" / "voter_names.tsv"
DB = ROOT / "assets" / "roll.sqlite"


def main() -> None:
    lines = [l for l in TSV.read_text(encoding="utf-8").splitlines() if l.strip() and not l.strip().startswith("#")]
    reader = csv.DictReader(lines, delimiter="\t")
    tsv: dict[int, dict[str, str]] = {}
    for row in reader:
        vid = int(row["id"])
        tsv[vid] = {k: (row.get(k) or "").strip() for k in ["name_te", "name_en", "relation_name_te", "relation_name_en", "ward", "epic"]}

    conn = sqlite3.connect(DB)
    conn.row_factory = sqlite3.Row
    db = {
        r["id"]: dict(r)
        for r in conn.execute(
            "SELECT id, ward, epic, name_te, name_en, relation_name_te, relation_name_en FROM voters ORDER BY id"
        )
    }
    conn.close()

    missing_in_tsv = set(db) - set(tsv)
    extra_in_tsv = set(tsv) - set(db)
    changed: list[tuple] = []
    unchanged_ids: list[int] = []
    for vid in sorted(db):
        if vid not in tsv:
            continue
        d, t = db[vid], tsv[vid]
        fields = ["name_te", "name_en", "relation_name_te", "relation_name_en"]
        diff = {f: (d[f], t[f]) for f in fields if (d.get(f) or "") != (t.get(f) or "")}
        if diff:
            changed.append((vid, d["ward"], d["epic"], diff))
        else:
            unchanged_ids.append(vid)

    meta_drift = [
        vid
        for vid in db
        if vid in tsv
        and (
            str(db[vid]["ward"]) != str(tsv[vid].get("ward", ""))
            or (db[vid]["epic"] or "") != tsv[vid].get("epic", "")
        )
    ]

    print("=== COUNTS ===")
    print("voters in roll", len(db))
    print("rows in tsv", len(tsv))
    print("name changes in tsv vs current roll.sqlite", len(changed))
    print("unchanged vs current roll", len(unchanged_ids))
    print("missing in tsv", len(missing_in_tsv))
    print("extra in tsv", len(extra_in_tsv))
    print("ward/epic column edited in tsv", len(meta_drift))
    if meta_drift:
        print("meta drift ids (first 15):", meta_drift[:15])

    empty = [vid for vid, t in tsv.items() if not t["name_te"] or not t["name_en"]]
    print("empty name_te or name_en in tsv", len(empty), empty[:15] if empty else "")

    by_te: dict[str, list[int]] = defaultdict(list)
    by_en: dict[str, list[int]] = defaultdict(list)
    for vid, t in tsv.items():
        te = t["name_te"].replace(" ", "")
        en = t["name_en"].lower().strip()
        if te:
            by_te[te].append(vid)
        if en:
            by_en[en].append(vid)
    dup_te = {k: v for k, v in by_te.items() if len(v) > 1}
    dup_en = {k: v for k, v in by_en.items() if len(v) > 1}
    print("duplicate name_te (no spaces)", len(dup_te))
    print("duplicate name_en", len(dup_en))

    if dup_te:
        print("\n=== DUPLICATE name_te (same spelling, different serial) ===")
        shown = 0
        for te, ids in sorted(dup_te.items(), key=lambda x: -len(x[1])):
            if shown >= 15:
                break
            print(f"  {len(ids)} ids {ids[:8]}{'...' if len(ids)>8 else ''} | {tsv[ids[0]]['name_te']}")
            shown += 1

    # Unchanged rows that still look like old extract issues (in TSV text)
    space_glitch = []
    digit_glitch = []
    for vid, t in tsv.items():
        for f in ("name_te", "relation_name_te"):
            val = t[f]
            if re.search(r"\s{2,}", val):
                space_glitch.append((vid, f, val))
            if re.search(r"[0-9]", val):
                digit_glitch.append((vid, f, val))
        en = t["name_en"]
        if re.search(r"\b[a-z]{2,}[A-Z]", en) or "  " in en:
            space_glitch.append((vid, "name_en", en))

    print("\n=== POSSIBLE REMAINING GLITCHES in your TSV ===")
    print("Telugu double-spaces or digits:", len(space_glitch) + len(digit_glitch))
    for x in (space_glitch + digit_glitch)[:25]:
        print(f"  id {x[0]} {x[1]}: {x[2][:70]}")

    # English still auto-ugly vs te (optional): unchanged rows only
    unchanged_glitch = [vid for vid in unchanged_ids if vid in {g[0] for g in digit_glitch + space_glitch}]
    print("unchanged rows with glitch flags", len(unchanged_glitch))

    # Similar names same ward household hint: same house epic - skip, use similar en in ward
    pairs: list[tuple] = []
    ids = sorted(tsv.keys())
    for a in ids:
        ward = tsv[a]["ward"]
        na = tsv[a]["name_en"].lower()
        if not na:
            continue
        for b in ids:
            if b <= a or tsv[b]["ward"] != ward:
                continue
            nb = tsv[b]["name_en"].lower()
            if not nb or na == nb:
                continue
            r = SequenceMatcher(None, na, nb).ratio()
            if r >= 0.9:
                pairs.append((r, a, b, tsv[a]["name_en"], tsv[b]["name_en"]))

    pairs.sort(reverse=True)
    print("\n=== VERY SIMILAR name_en (same ward, ratio>=0.90) — may be same person or typo ===")
    seen: set[tuple[int, int]] = set()
    n = 0
    for r, a, b, na, nb in pairs:
        key = (min(a, b), max(a, b))
        if key in seen:
            continue
        seen.add(key)
        print(f"  {r:.2f} id{a}/id{b}: {na} | {nb}")
        n += 1
        if n >= 30:
            break

    print("\n=== CHANGE SUMMARY BY FIELD ===")
    field_counts = defaultdict(int)
    for _vid, _w, _e, diff in changed:
        for f in diff:
            field_counts[f] += 1
    for f, c in sorted(field_counts.items()):
        print(f"  {f}: {c} rows")

    # Rows you edited relation but not name or vice versa - only name_te changed
    only_en = [vid for vid, _w, _e, d in changed if set(d.keys()) == {"name_en"}]
    only_te = [vid for vid, _w, _e, d in changed if set(d.keys()) == {"name_te"}]
    print("rows with ONLY name_en changed", len(only_en))
    print("rows with ONLY name_te changed", len(only_te))
    if only_te[:10]:
        print("  sample only_te ids:", only_te[:15])


if __name__ == "__main__":
    main()
