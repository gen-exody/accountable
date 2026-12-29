"""The connection settings, and one transaction for each request."""

from collections.abc import Iterator
from functools import lru_cache
from pathlib import Path

from sqlalchemy import Connection, Engine, create_engine, event

from accountable.settings import database_path


@lru_cache
def _engine_for(path: Path) -> Engine:
    path.parent.mkdir(parents=True, exist_ok=True)
    # With autocommit off, creating and dropping tables is part of the transaction too
    engine = create_engine(f"sqlite:///{path}", connect_args={"autocommit": False})

    @event.listens_for(engine, "connect")
    def enforce_links(dbapi_connection, _record):
        # From SQLAlchemy's documentation. Inside a transaction the setting does nothing and gives no error, so autocommit
        # is switched on for a moment.
        autocommit = dbapi_connection.autocommit
        dbapi_connection.autocommit = True
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()
        dbapi_connection.autocommit = autocommit

    return engine


def get_engine() -> Engine:
    return _engine_for(database_path())


def transaction() -> Iterator[Connection]:
    """Everything a request does happens completely or not at all."""
    with get_engine().begin() as connection:
        yield connection
