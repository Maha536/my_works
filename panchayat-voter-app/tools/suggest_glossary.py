"""Suggest English surname tokens missing from src/glossary.ts (run after extract).

Usage: python tools/suggest_glossary.py
"""
from __future__ import annotations

import re
import sqlite3
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DB = ROOT / "assets" / "roll.sqlite"
GLOSSARY = ROOT / "src" / "glossary.ts"


def known_aliases() -> set[str]:
    text = GLOSSARY.read_text(encoding="utf-8")
    aliases: set[str] = set()
    for block in re.findall(r"aliasesEn:\s*\[(.*?)\]", text, re.S):
        for item in re.findall(r'"([^"]+)"', block):
            aliases.add(item.lower())
            aliases.add(item.lower().split()[0])
    return aliases


def main() -> None:
    if not DB.exists():
        print("Missing", DB, "- run: python tools/extract_roll.py")
        return
    known = known_aliases()
    conn = sqlite3.connect(DB)
    tokens: Counter[str] = Counter()
    for name_en, name_te in conn.execute("SELECT name_en, name_te FROM voters"):
        parts = name_en.split()
        if parts:
            tokens[parts[-1].lower()] += 1
        for part in name_en.split():
            if len(part) > 3:
                tokens[part.lower()] += 1
    print("Top tokens not clearly in glossary (add to src/glossary.ts):\n")
    shown = 0
    for token, count in tokens.most_common(80):
        if token in known:
            continue
        if any(token in alias or alias in token for alias in known if len(alias) > 3):
            continue
        sample = conn.execute(
            "SELECT name_te FROM voters WHERE name_en LIKE ? LIMIT 1", (f"%{token}%",)
        ).fetchone()
        te = sample[0] if sample else ""
        print(f"  {count:4}  {token:20}  te sample: {te[:40]}")
        shown += 1
        if shown >= 25:
            break
    conn.close()


if __name__ == "__main__":
    main()
