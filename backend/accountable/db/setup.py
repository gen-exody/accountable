"""The first start, `npm run seed` and `npm run clear`. Each is one transaction, so an interrupted one leaves nothing."""

from sqlalchemy import Connection, delete, inspect

from accountable import clock
from accountable.db import sample_data
from accountable.db.connection import get_engine
from accountable.db.tables import metadata


def _load_sample_data(db: Connection) -> None:
    rows = sample_data.build(clock.today(), clock.now())
    for table in metadata.sorted_tables:
        db.execute(table.insert(), rows[table.name])


def prepare() -> None:
    """The first start creates the tables and loads the sample data. Tables that exist, even empty ones, are left alone."""
    with get_engine().begin() as db:
        if not inspect(db).get_table_names():
            metadata.create_all(db)
            _load_sample_data(db)


def seed() -> None:
    """Rebuilds the tables inside the file. The file itself stays, because Windows won't delete it while the app runs."""
    with get_engine().begin() as db:
        metadata.drop_all(db)
        metadata.create_all(db)
        _load_sample_data(db)


def clear() -> None:
    """Empties the tables but keeps them, so the next start doesn't load the sample data."""
    with get_engine().begin() as db:
        metadata.create_all(db)
        for table in reversed(metadata.sorted_tables):
            db.execute(delete(table))
