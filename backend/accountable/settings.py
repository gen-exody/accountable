"""Where the database file is."""

import os
from pathlib import Path

DEFAULT_DATABASE = Path(__file__).resolve().parents[1] / "data" / "accountable.db"


def database_path() -> Path:
    chosen = os.environ.get("ACCOUNTABLE_DB")
    return Path(chosen).resolve() if chosen else DEFAULT_DATABASE
