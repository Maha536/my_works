import re
import sqlite3
from pathlib import Path

db = Path(__file__).resolve().parents[1] / "assets" / "roll.sqlite"
conn = sqlite3.connect(db)
rows = conn.execute("SELECT id, name_te, relation_name_te FROM voters").fetchall()

def issues(name: str) -> list[str]:
    out = []
    if re.search(r"[A-Za-z]", name):
        out.append("latin")
    if re.search(r"[0-9]", name):
        out.append("digit")
    if "  " in name:
        out.append("double-space")
    if name.startswith(" ") or name.endswith(" "):
        out.append("trim")
    if re.search(r"[ాిీుూృెేైొోౌ]{2,}", name):
        out.append("repeat-matras")
    if re.search(r"^[ాిీుూ]", name):
        out.append("leading-matra")
    if len(name.split()) > 4:
        out.append("many-words")
    return out

bad = [(i, n, r, issues(n)) for i, n, r in rows if issues(n)]
print("total", len(rows), "with issues", len(bad))
for item in bad[:25]:
    print(item)
