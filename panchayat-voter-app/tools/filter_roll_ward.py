"""Replace assets/roll.sqlite with voters from a single ward (for ward-only APK builds).

Usage:
  python tools/filter_roll_ward.py 3
  python tools/filter_roll_ward.py --restore
"""

from __future__ import annotations

import shutil
import sqlite3
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DB = ROOT / "assets" / "roll.sqlite"
BACKUP = ROOT / "assets" / "roll.full.sqlite"


def backup() -> None:
    if not DB.exists():
        raise SystemExit(f"Missing {DB}")
    if not BACKUP.exists():
        shutil.copy2(DB, BACKUP)
        print(f"Backed up full roll → {BACKUP.name}")


def restore() -> None:
    if not BACKUP.exists():
        raise SystemExit(f"No backup {BACKUP} — cannot restore")
    shutil.copy2(BACKUP, DB)
    print(f"Restored full roll from {BACKUP.name}")


def filter_ward(ward: int) -> None:
    backup()
    shutil.copy2(BACKUP, DB)
    conn = sqlite3.connect(DB)
    before = conn.execute("SELECT COUNT(*) FROM voters").fetchone()[0]
    conn.execute("DELETE FROM voters WHERE ward != ?", (ward,))
    after = conn.execute("SELECT COUNT(*) FROM voters").fetchone()[0]
    conn.commit()
    conn.close()
    print(f"Ward {ward} only: {after} voters kept ({before - after} removed)")


def main() -> None:
    if len(sys.argv) < 2:
        raise SystemExit("Usage: filter_roll_ward.py <ward_number> | --restore")
    arg = sys.argv[1].strip()
    if arg == "--restore":
        restore()
        return
    ward = int(arg)
    filter_ward(ward)


if __name__ == "__main__":
    main()