"""Merge phone-exported voter-edits JSON into tools/voter_names.tsv (alive, names, phone)."""

from __future__ import annotations

import csv
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_TSV = ROOT / "tools" / "voter_names.tsv"

NAME_FIELDS = ("name_te", "name_en", "relation_name_te", "relation_name_en")

# Phone export JSON uses camelCase (see src/corrections.ts).
PATCH_ALIASES: dict[str, str] = {
    "nameTe": "name_te",
    "nameEn": "name_en",
    "relationNameTe": "relation_name_te",
    "relationNameEn": "relation_name_en",
}


def normalize_patch(patch: dict) -> dict:
    out: dict = {}
    for key, val in patch.items():
        target = PATCH_ALIASES.get(key, key)
        out[target] = val
    return out


def load_edits(path: Path) -> dict[int, dict]:
    data = json.loads(path.read_text(encoding="utf-8"))
    raw = data.get("corrections", data) if isinstance(data, dict) else {}
    out: dict[int, dict] = {}
    for key, patch in raw.items():
        try:
            vid = int(key)
        except (TypeError, ValueError):
            continue
        if isinstance(patch, dict):
            out[vid] = patch
    return out


def merge_tsv(tsv: Path, edits: dict[int, dict]) -> tuple[int, int]:
    comment_lines: list[str] = []
    data_lines: list[str] = []
    for line in tsv.read_text(encoding="utf-8").splitlines():
        if not line.strip() or line.strip().startswith("#"):
            comment_lines.append(line)
        else:
            data_lines.append(line)
    if not data_lines:
        raise SystemExit("TSV has no data rows")
    reader = csv.DictReader(data_lines, delimiter="\t")
    fieldnames = list(reader.fieldnames or [])
    for extra in ("alive", "phone"):
        if extra not in fieldnames:
            fieldnames.append(extra)
    alive_merged = 0
    other_merged = 0
    rows_out: list[dict[str, str]] = []
    for row in reader:
        vid_raw = (row.get("id") or "").strip()
        try:
            vid = int(vid_raw)
        except ValueError:
            rows_out.append({k: row.get(k, "") for k in fieldnames})
            continue
        raw_patch = edits.get(vid)
        patch = normalize_patch(raw_patch) if raw_patch else {}
        if patch:
            for field in NAME_FIELDS:
                if field in patch and str(patch[field]).strip():
                    row[field] = str(patch[field]).strip()
                    other_merged += 1
            if "alive" in patch:
                row["alive"] = "0" if patch["alive"] is False else "1"
                alive_merged += 1
            if patch.get("phone") and str(patch["phone"]).strip():
                row["phone"] = str(patch["phone"]).strip()
                other_merged += 1
        rows_out.append({k: row.get(k, "") for k in fieldnames})
    body = "\n".join(
        [
            *comment_lines,
            "\t".join(fieldnames),
            *("\t".join((row.get(col) or "") for col in fieldnames) for row in rows_out),
        ]
    )
    tsv.write_text(body + "\n", encoding="utf-8")
    return alive_merged, other_merged


def main() -> None:
    if len(sys.argv) < 2:
        raise SystemExit("Usage: python tools/merge_device_edits.py <voter-edits.json> [voter_names.tsv]")
    edits_path = Path(sys.argv[1])
    tsv_path = Path(sys.argv[2]) if len(sys.argv) > 2 else DEFAULT_TSV
    if not edits_path.exists():
        raise SystemExit(f"Missing {edits_path}")
    if not tsv_path.exists():
        raise SystemExit(f"Missing {tsv_path}")
    edits = load_edits(edits_path)
    if not edits:
        raise SystemExit("No corrections in JSON")
    dead = sum(1 for p in edits.values() if p.get("alive") is False)
    alive_n, other_n = merge_tsv(tsv_path, edits)
    print(f"merged {len(edits)} voter patch(es) from {edits_path.name}")
    print(f"deceased marks in file: {dead}; alive column updates: {alive_n}; name/phone fields: {other_n}")
    print(f"updated → {tsv_path}")
    print("Next: npm run apply:corrections && npm run build:apk:local")


if __name__ == "__main__":
    main()
