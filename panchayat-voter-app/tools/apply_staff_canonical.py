"""Apply tools/surname_canonical.tsv + tools/given_names_canonical.tsv to voter_names.tsv."""

from __future__ import annotations

import csv
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TSV = ROOT / "tools" / "voter_names.tsv"
SUR = ROOT / "tools" / "surname_canonical.tsv"
GIVEN = ROOT / "tools" / "given_names_canonical.tsv"
MASTER = ROOT / "tools" / "surname_master_review.tsv"

NAME_FIELDS = ("name_te", "name_en", "relation_name_te", "relation_name_en")


def split_name(text: str) -> tuple[str, str]:
    parts = text.strip().split()
    if not parts:
        return "", ""
    if len(parts) == 1:
        return "", parts[0]
    return " ".join(parts[:-1]), parts[-1]


def join_name(given: str, sur: str) -> str:
    given = given.strip()
    sur = sur.strip()
    if given and sur:
        return f"{given} {sur}"
    return given or sur


def load_surname_maps() -> tuple[dict[str, tuple[str, str]], dict[str, tuple[str, str]]]:
    """te_last -> (canonical_te, canonical_en); en_lower -> same."""
    te_map: dict[str, tuple[str, str]] = {}
    en_map: dict[str, tuple[str, str]] = {}

    def add(te_sur: str, en_sur: str) -> None:
        te_sur = te_sur.strip()
        en_sur = en_sur.strip()
        if not te_sur or not en_sur:
            return
        pair = (te_sur, en_sur)
        te_map[te_sur] = pair
        en_map[en_sur.lower()] = pair

    if SUR.exists():
        for line in SUR.read_text(encoding="utf-8").splitlines():
            if not line.strip() or line.startswith("#"):
                continue
            cols = line.split("\t")
            if cols[0] == "canonical_en":
                continue
            if len(cols) >= 2:
                add(cols[1], cols[0])

    if MASTER.exists():
        for line in MASTER.read_text(encoding="utf-8").splitlines():
            if not line.strip() or line.startswith("canonical_en"):
                continue
            cols = line.split("\t")
            if len(cols) < 4:
                continue
            can_en, _, can_te = cols[0], cols[1], cols[2]
            te_vars = cols[3]
            for chunk in te_vars.split(";"):
                chunk = chunk.strip()
                if not chunk:
                    continue
                te = re.sub(r"\(\d+\)$", "", chunk).strip()
                if te:
                    add(te, can_en)

    merge_telugu = {
        "బతుల": "బత్తుల",
        "బత్తల": "బత్తల",
        "నాదేండ్ల": "నాదెండ్ల",
        "నాదెళ్ల": "నాదెళ్ల",
        "వెముల": "వేముల",
        "జంపల": "జంపాల",
        "రావిళ్ళ": "రావిళ్ల",
        "దేరంగుల": "డేరంగుల",
        "తెల్లగోర్ల": "తెల్లగొర్ల",
        "తెలగొర్ల": "తెల్లగొర్ల",
        "తెల్లగార్ల": "తెల్లగొర్ల",
        "కొతులూరి": "కొత్తులూరి",
        "కోండమ్మ": "కొండమ్మ",
        "మల్యాద్రి": "మాల్యాద్రి",
        "వేంగయ్య": "వెంగయ్య",
        "వెంకటేస్వర్లు": "వెంకటేశ్వర్లు",
        "కోమటిగుంట్ల్ల": "కోమటిగుంట్ల",
        "అన్నమనేని": "అనమనేని",
        "అనమ్నేనీ": "అనమనేని",
        "నడిమిపల్లి": "నడింపల్లి",
        "నడింపల్లి": "నడింపల్లి",
        "బోలిగోర్ల": "బొరిగొర్ల",
        "బొలిగొర్ల": "బొరిగొర్ల",
        "దాగుపాటి": "దగ్గుపాటి",
        "దగుపాటి": "దగ్గుపాటి",
        "నలపాటి": "నల్లపాటి",
        "చేన్నమ్మ": "చెన్నమ్మ",
        "తిరుపాటయ్య": "తిరుపతయ్య",
        "రమేశ్": "రమేష్",
        "మనస": "మానస",
    }
    for src, dst in merge_telugu.items():
        if dst in te_map:
            te_map[src] = te_map[dst]

    en_fixes = {
        "battula": "Bathula",
        "batthula": "Bathula",
        "battala": "Bathala",
        "nadendla": "Nadendla",
        "nadella": "Nadella",
        "tellagorla": "Tellagorla",
        "thellagorla": "Tellagorla",
        "komatiguntla": "Komatiguntla",
        "kutagundla": "Kutagundla",
        "kutagulla": "Kutagundla",
        "kutgundla": "Kutagundla",
        "nadimipalli": "Nadimpalli",
        "shrinivasulu": "Srinivasulu",
        "ratnamma": "Rathnamma",
        "borigorla": "Borigorla",
        "boligorla": "Borigorla",
        "tirupatamma": "Tirupathamma",
        "sridevi": "Sridevi",
        "shridevi": "Sridevi",
        "sravani": "Sravani",
        "sirisha": "Sirisha",
        "shirisha": "Sirisha",
    }
    for bad, good in en_fixes.items():
        if good.lower() in en_map:
            en_map[bad] = en_map[good.lower()]

    return te_map, en_map


def load_given_map() -> dict[str, tuple[str, str]]:
    """given_te -> (given_te canonical, given_en)."""
    out: dict[str, tuple[str, str]] = {}
    if not GIVEN.exists():
        return out
    for line in GIVEN.read_text(encoding="utf-8").splitlines():
        if not line.strip() or line.startswith("#"):
            continue
        cols = line.split("\t")
        if cols[0] == "count":
            continue
        if len(cols) < 3:
            continue
        te, en = cols[1].strip(), cols[2].strip()
        if not te or not en or en == "?":
            continue
        out[te] = (te, en)
    merges = {
        "రమేశ్": ("రమేష్", "Ramesh"),
        "మల్యాద్రి": ("మాల్యాద్రి", "Malyadri"),
        "లక్ష్మి దేవి": ("లక్ష్మీదేవి", "Lakshmidevi"),
        "శాంతి": ("శాంతి", "Santhi"),
        "శాంతీ": ("శాంతి", "Santhi"),
        "వేంకటనారాయణ": ("వెంకట నారాయణ", "Venkata Narayana"),
    }
    for src, pair in merges.items():
        out[src] = pair
    return out


def norm_en(s: str) -> str:
    return re.sub(r"[^a-z]", "", s.lower())


def apply_pair(te: str, en: str, te_map: dict, en_map: dict, given_map: dict) -> tuple[str, str, bool]:
    g_te, s_te = split_name(te)
    g_en, s_en = split_name(en)
    changed = False

    if g_te in given_map:
        can_g_te, can_g_en = given_map[g_te]
        if g_te != can_g_te:
            g_te = can_g_te
            changed = True
        if en and norm_en(g_en) != norm_en(can_g_en):
            g_en = can_g_en
            changed = True

    if s_te in te_map:
        can_te, can_en = te_map[s_te]
        if s_te != can_te or (s_en and norm_en(s_en) != norm_en(can_en)):
            s_te, s_en = can_te, can_en
            changed = True
    elif s_en and norm_en(s_en) in en_map:
        can_te, can_en = en_map[norm_en(s_en)]
        s_te, s_en = can_te, can_en
        changed = True

    new_te = join_name(g_te, s_te)
    new_en = join_name(g_en, s_en)
    return new_te, new_en, changed or new_te != te or new_en != en


def main() -> None:
    if not TSV.exists():
        raise SystemExit(f"Missing {TSV}")
    te_map, en_map = load_surname_maps()
    given_map = load_given_map()

    lines = TSV.read_text(encoding="utf-8").splitlines()
    comments: list[str] = []
    body: list[str] = []
    for line in lines:
        if not line.strip() or line.strip().startswith("#"):
            comments.append(line)
        else:
            body.append(line)
    reader = csv.DictReader(body, delimiter="\t")
    fieldnames = list(reader.fieldnames or [])
    rows = list(reader)
    touched = 0
    for row in rows:
        pairs = [
            ("name_te", "name_en"),
            ("relation_name_te", "relation_name_en"),
        ]
        row_changed = False
        for tk, ek in pairs:
            old_te, old_en = (row.get(tk) or "").strip(), (row.get(ek) or "").strip()
            if not old_te:
                continue
            new_te, new_en, ch = apply_pair(old_te, old_en or "", te_map, en_map, given_map)
            if ch:
                row[tk] = new_te
                if new_en:
                    row[ek] = new_en
                row_changed = True
        if row_changed:
            touched += 1

    out_lines = [
        *comments,
        "\t".join(fieldnames),
        *("\t".join((row.get(c) or "") for c in fieldnames) for row in rows),
    ]
    TSV.write_text("\n".join(out_lines) + "\n", encoding="utf-8")
    print(f"apply_staff_canonical: {touched} voter row(s) updated in {TSV.name}")


if __name__ == "__main__":
    main()