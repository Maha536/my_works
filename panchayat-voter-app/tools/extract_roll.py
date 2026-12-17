"""Turn a gram-panchayat voter-list PDF into one SQLite file the app can open.

Usage:
  python tools/extract_roll.py "C:\\path\\roll.pdf" "assets\\roll.sqlite"
"""

from __future__ import annotations

import re
import sqlite3
import sys
from pathlib import Path

import pymupdf

sys.path.insert(0, str(Path(__file__).resolve().parent))
from phonetics import INDEPENDENT_VOWELS, clean_telugu, display_name, loose_key

ROOT = Path(__file__).resolve().parents[1]
PDF = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(r"C:\Users\DELL\Downloads\PEDDIREDDY.pdf")
OUT = Path(sys.argv[2]) if len(sys.argv) > 2 else ROOT / "assets" / "roll.sqlite"

COL_BREAKS = (207.0, 386.0)
LABEL_RE = re.compile(
    r"ఓటరు పేరు|తండ్రి|భర్త|తల్లి|వయస్సు|లింగము|ఇంటి సంఖ్య|ఐడి|పం\.ఓ\.జా\.వ\.సం|అ\.ఓ\.జా"
)


def column_of(x: float) -> int:
    if x < COL_BREAKS[0]:
        return 0
    if x < COL_BREAKS[1]:
        return 1
    return 2


def join_line(spans: list[tuple[float, float, str]]) -> str:
    spans = sorted(spans, key=lambda item: item[0])
    parts: list[str] = []
    prev_x1 = None
    for x0, x1, text in spans:
        if prev_x1 is not None:
            gap = x0 - prev_x1
            prev_tail = parts[-1][-1] if parts else ""
            next_head = text[0] if text else ""
            insert = False
            if gap > 10:
                insert = True
            elif gap > 4:
                if prev_tail in INDEPENDENT_VOWELS or next_head in INDEPENDENT_VOWELS:
                    insert = True
            if insert and parts and not parts[-1].endswith(" ") and not text.startswith(" "):
                parts.append(" ")
        parts.append(text)
        prev_x1 = x1
    return clean_telugu("".join(parts))


def page_lines(page: pymupdf.Page) -> tuple[list[tuple[float, str]], list[list[tuple[float, str]]]]:
    header: list[tuple[float, float, str]] = []
    columns: list[list[tuple[float, float, float, str]]] = [[], [], []]
    data = page.get_text("dict")
    for block in data["blocks"]:
        if block["type"] != 0:
            continue
        for line in block["lines"]:
            x0, y0, x1, y1 = line["bbox"]
            if y1 - y0 > 22:
                continue
            text = "".join(span["text"] for span in line["spans"])
            if "ANDHRA" in text or "PRADESH" in text or text.strip() == "SEC":
                continue
            if y0 < 96:
                header.append((y0, x0, x1, text))
                continue
            if y0 > 785:
                continue
            columns[column_of(x0)].append((y0, x0, x1, text))

    def cluster(
        items: list[tuple[float, float, float, str]], split_gap: float | None = None
    ) -> list[tuple[float, str]]:
        items = sorted(items, key=lambda item: (item[0], item[1]))
        grouped: list[list[tuple[float, float, str]]] = []
        anchors: list[float] = []
        for y0, x0, x1, text in items:
            if not grouped or y0 - anchors[-1] > 3.6:
                grouped.append([])
                anchors.append(y0)
            grouped[-1].append((x0, x1, text))
        result: list[tuple[float, str]] = []
        for anchor, spans in zip(anchors, grouped):
            spans = sorted(spans, key=lambda item: item[0])
            buckets: list[list[tuple[float, float, str]]] = [[]]
            prev_x1 = None
            for span in spans:
                if split_gap is not None and prev_x1 is not None and span[0] - prev_x1 > split_gap:
                    buckets.append([])
                buckets[-1].append(span)
                prev_x1 = span[1]
            for bucket in buckets:
                text = join_line(bucket)
                if text:
                    result.append((anchor, text))
        return result

    return cluster(header, split_gap=36), [cluster(col) for col in columns]


def parse_card(lines: list[tuple[float, str]]) -> dict | None:
    name_parts: list[str] = []
    relation_parts: list[str] = []
    relation = ""
    mode = ""
    pending_value = ""
    card: dict = {}
    for _y, raw in lines:
        stripped = raw.strip()
        text = stripped.strip(" :")
        if not text:
            continue
        gp = re.search(r"పం\.ఓ\.జా\.వ\.సం\.?\s*([0-9]+)", text)
        ac = re.search(r"అ\.ఓ\.జా\.వ\.సం\.?\s*([0-9]+)\s*-\s*([0-9]+)\s*-\s*([0-9]+)", text)
        if gp:
            card["id"] = int(gp.group(1))
        if ac:
            card["ac_no"] = ac.group(1)
            card["part_no"] = ac.group(2)
            card["ac_serial"] = ac.group(3)
            card["ac_ref"] = f"{ac.group(1)}-{ac.group(2)}-{ac.group(3)}"
        # A value sometimes sits just above its label. Hold it until the label arrives.
        if stripped.startswith(":") and "పేరు" not in text and "వయస్సు" not in text and "లింగము" not in text and "సంఖ్య" not in text and "ఐడి" not in text:
            if mode == "name" and name_parts:
                mode = "relation"
                relation = relation or "other"
                relation_parts = [text]
            else:
                pending_value = text
            continue
        if "ఓటరు పేరు" in text:
            mode = "name"
            name_parts = []
            after = text.split(":", 1)[1].strip() if ":" in text else pending_value
            pending_value = ""
            if after:
                name_parts.append(after)
            continue
        rel = re.search(r"(తండ్రి|భర్త|తల్లి)\s*పేరు\s*:?\s*(.*)", text)
        if rel:
            mode = "relation"
            relation = {"తండ్రి": "father", "భర్త": "husband", "తల్లి": "mother"}[rel.group(1)]
            relation_parts = []
            after = rel.group(2).strip() or pending_value
            pending_value = ""
            if after:
                relation_parts.append(after)
            continue
        if "వయస్సు" in text or "లింగము" in text:
            mode = ""
            pending_value = ""
            age = re.search(r"వయస్సు[^\d]{0,30}([0-9]{1,3})", text)
            gender = re.search(r"లింగము\s*:?\s*(పు|స్త్రీ|స్|ఇతర)", text)
            if age:
                card["age"] = int(age.group(1))
            if gender:
                card["gender"] = {"పు": "male", "స్త్రీ": "female", "స్": "female", "ఇతర": "other"}[
                    gender.group(1)
                ]
            continue
        if "ఇంటి సంఖ్య" in text:
            mode = ""
            pending_value = ""
            house = text.split(":", 1)[1].strip() if ":" in text else ""
            card["house"] = house
            continue
        if "ఐడి" in text:
            mode = ""
            pending_value = ""
            epic = re.search(r"[A-Z]{3}[0-9]{7}", text)
            if epic:
                card["epic"] = epic.group(0)
            continue
        if mode == "name" and not LABEL_RE.search(text):
            name_parts.append(text)
        elif mode == "relation" and not LABEL_RE.search(text):
            relation_parts.append(text)
    if "id" not in card or "epic" not in card:
        return None
    card["name_te"] = clean_telugu(" ".join(name_parts))
    card["relation"] = relation
    card["relation_name_te"] = clean_telugu(" ".join(relation_parts))
    card.setdefault("age", None)
    card.setdefault("gender", "")
    card.setdefault("house", "")
    card.setdefault("ac_no", "")
    card.setdefault("part_no", "")
    card.setdefault("ac_serial", "")
    card.setdefault("ac_ref", "")
    return card


def header_value(lines: list[tuple[float, str]], pattern: str) -> str:
    blob = "\n".join(text for _y, text in lines)
    found = re.search(pattern, blob)
    return clean_telugu(found.group(1)) if found else ""


def photos_by_card(page: pymupdf.Page, cards: list[dict]) -> None:
    doc = page.parent
    for info in page.get_image_info(xrefs=True):
        if info["width"] < 40 or info["height"] < 40:
            continue
        x0, y0, x1, y1 = info["bbox"]
        cx = (x0 + x1) / 2
        cy = (y0 + y1) / 2
        col = column_of(cx)
        match = None
        for card in cards:
            if card["col"] == col and card["y0"] - 4 <= cy <= card["y1"] + 4:
                match = card
                break
        if match is None or match.get("photo"):
            continue
        image = doc.extract_image(info["xref"])
        if image and image.get("image"):
            match["photo"] = image["image"]


def ward_from_page(header: list[tuple[float, str]], page_text: str) -> int:
    blob = clean_telugu(" ".join(text for _y, text in header))
    match = re.search(r"వార్డు\s*.+?:\s*([0-9]+)", blob)
    if match:
        return int(match.group(1))
    top = clean_telugu(page_text[:900])
    match = re.search(r"వార్డు\s*.+?:\s*([0-9]+)", top)
    return int(match.group(1)) if match else 0


def extract(pdf_path: Path) -> tuple[dict, list[dict]]:
    doc = pymupdf.open(pdf_path)
    meta = {
        "year": "2026",
        "panchayat_te": "",
        "mandal_te": "",
        "district_te": "",
        "constituency_te": "",
        "source": pdf_path.name,
    }
    voters: list[dict] = []
    for index in range(doc.page_count):
        page = doc[index]
        if not re.search(r"[A-Z]{3}[0-9]{7}", page.get_text("text")):
            continue
        header, columns = page_lines(page)
        if not meta["panchayat_te"]:
            meta["panchayat_te"] = header_value(header, r"పంచాయతీ\s*:\s*([^\s:]+)")
            meta["mandal_te"] = header_value(header, r"మండలము\s*:\s*([^\s:]+)")
            meta["district_te"] = header_value(header, r"జిల్లా\s*:\s*(.+)")
            meta["constituency_te"] = header_value(header, r"([^\n]+?)\s+శాసనసభ")
        ward = ward_from_page(header, page.get_text("text"))
        for col_index, lines in enumerate(columns):
            cards: list[list[tuple[float, str]]] = []
            current: list[tuple[float, str]] = []
            for item in lines:
                if "పం.ఓ.జా.వ.సం" in item[1] and current:
                    cards.append(current)
                    current = [item]
                else:
                    current.append(item)
            if current:
                cards.append(current)
            parsed = []
            for card_lines in cards:
                card = parse_card(card_lines)
                if not card:
                    continue
                card["ward"] = ward
                card["col"] = col_index
                card["y0"] = card_lines[0][0]
                card["y1"] = card_lines[-1][0] + 18
                card["page"] = index
                parsed.append(card)
            for i, card in enumerate(parsed):
                if i + 1 < len(parsed):
                    card["y1"] = parsed[i + 1]["y0"] - 1
                else:
                    card["y1"] = 790
            photos_by_card(page, parsed)
            voters.extend(parsed)
    voters.sort(key=lambda item: item["id"])
    for voter in voters:
        voter["name_en"] = display_name(voter["name_te"])
        voter["relation_name_en"] = display_name(voter["relation_name_te"])
        voter["name_key"] = loose_key(voter["name_te"])
        voter["relation_key"] = loose_key(voter["relation_name_te"])
    meta["panchayat_en"] = display_name(meta["panchayat_te"])
    meta["mandal_en"] = display_name(meta["mandal_te"])
    meta["district_en"] = display_name(meta["district_te"])
    meta["constituency_en"] = display_name(meta["constituency_te"])
    return meta, voters


def write_db(path: Path, meta: dict, voters: list[dict]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    if path.exists():
        path.unlink()
    conn = sqlite3.connect(path)
    conn.executescript(
        """
        CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT);
        CREATE TABLE voters (
          id INTEGER PRIMARY KEY,
          ward INTEGER,
          name_te TEXT,
          name_en TEXT,
          relation TEXT,
          relation_name_te TEXT,
          relation_name_en TEXT,
          age INTEGER,
          gender TEXT,
          house TEXT,
          epic TEXT,
          ac_no TEXT,
          part_no TEXT,
          ac_serial TEXT,
          ac_ref TEXT,
          name_key TEXT,
          relation_key TEXT,
          photo BLOB
        );
        CREATE INDEX idx_epic ON voters(epic);
        CREATE INDEX idx_ward ON voters(ward);
        CREATE INDEX idx_house ON voters(ward, house);
        """
    )
    conn.executemany("INSERT INTO meta VALUES (?, ?)", [(k, v or "") for k, v in meta.items()])
    conn.executemany(
        """
        INSERT INTO voters (
          id, ward, name_te, name_en, relation, relation_name_te, relation_name_en,
          age, gender, house, epic, ac_no, part_no, ac_serial, ac_ref, name_key, relation_key, photo
        ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
        """,
        [
            (
                v["id"],
                v["ward"],
                v["name_te"],
                v["name_en"],
                v["relation"],
                v["relation_name_te"],
                v["relation_name_en"],
                v["age"],
                v["gender"],
                v["house"],
                v["epic"],
                v["ac_no"],
                v["part_no"],
                v["ac_serial"],
                v["ac_ref"],
                v["name_key"],
                v["relation_key"],
                v.get("photo"),
            )
            for v in voters
        ],
    )
    conn.commit()
    conn.close()


def report(meta: dict, voters: list[dict]) -> None:
    ids = [v["id"] for v in voters]
    epics = [v["epic"] for v in voters]
    missing_photo = sum(1 for v in voters if not v.get("photo"))
    missing_name = sum(1 for v in voters if not v["name_te"])
    genders: dict[str, int] = {}
    wards: dict[int, int] = {}
    for voter in voters:
        genders[voter["gender"] or "?"] = genders.get(voter["gender"] or "?", 0) + 1
        wards[voter["ward"]] = wards.get(voter["ward"], 0) + 1
    print("panchayat", meta.get("panchayat_te"), meta.get("panchayat_en"))
    print("mandal", meta.get("mandal_te"), "district", meta.get("district_te"))
    print("constituency", meta.get("constituency_te"))
    print("voters", len(voters), "id range", min(ids), max(ids), "unique", len(set(ids)))
    print("unique epics", len(set(epics)))
    print("genders", genders)
    print("wards", dict(sorted(wards.items())))
    print("missing photo", missing_photo, "missing name", missing_name)
    for voter in voters[:8]:
        print(
            f"{voter['id']:4} {voter['name_te']} | {voter['name_en']} | {voter['relation']} {voter['relation_name_en']} | {voter['age']} {voter['gender']} | {voter['house']} | {voter['epic']} | w{voter['ward']} photo={bool(voter.get('photo'))}"
        )


if __name__ == "__main__":
    meta, voters = extract(PDF)
    report(meta, voters)
    write_db(OUT, meta, voters)
    print("wrote", OUT, OUT.stat().st_size)
