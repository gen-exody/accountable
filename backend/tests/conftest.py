"""Each test gets its own temporary database and a fixed date: Monday, December 28, 2026, at 10 in the morning."""

from datetime import date, datetime, timedelta

import pytest

from accountable import clock, settings
from accountable.db import connection, queries
from accountable.db.tables import metadata
from accountable.rules import activities, contacts, deals, organizations

TODAY = date(2026, 12, 28)
# The backend refuses the test client's own default, http://testserver
ADDRESS = "http://localhost"


def days(number: int) -> date:
    """A date that many days from today, or before it when negative."""
    return clock.today() + timedelta(days=number)


@pytest.fixture
def set_today(monkeypatch):
    def set_date(today: date, hour: int = 10) -> datetime:
        now = datetime(today.year, today.month, today.day, hour).astimezone()
        monkeypatch.setattr(clock, "today", lambda: today)
        monkeypatch.setattr(clock, "now", lambda: now)
        return now

    return set_date


@pytest.fixture(autouse=True)
def database(tmp_path, monkeypatch, set_today):
    """No test can reach the real file."""
    path = tmp_path / "test.db"
    monkeypatch.setenv("ACCOUNTABLE_DB", str(path))
    if settings.database_path() == settings.DEFAULT_DATABASE:
        pytest.exit("The tests would use the real database. Nothing was run.", returncode=1)
    set_today(TODAY)
    yield path
    connection.get_engine().dispose()
    connection._engine_for.cache_clear()


@pytest.fixture
def db():
    """Empty tables, in a transaction that's undone after the test."""
    with connection.get_engine().connect() as db:
        metadata.create_all(db)
        yield db


class Make:
    """Adds records with as little typing as possible."""

    def __init__(self, db):
        self.db = db

    def organization(self, name="Harbor Foods", **values) -> dict:
        return organizations.add(self.db, {"name": name, **values})

    def contact(self, name="Maya Chen", **values) -> dict:
        return contacts.add(self.db, {"name": name, **values})

    def deal(self, name="Dock cameras", **values) -> dict:
        return deals.add(self.db, {"name": name, "value_cents": 100_000, "close_date": days(30), **values})

    def activity(self, description="Called", **values) -> dict:
        return activities.add(self.db, {"description": description, "happened_at": clock.now(), **values})


@pytest.fixture
def make(db):
    return Make(db)


@pytest.fixture
def column(db):
    """The names of the cards in a column, from top to bottom. Checks that their places count up from 0 with no gaps."""

    def names(stage: str) -> list[str]:
        cards = [deal for deal in deals.list_all(db) if deal["stage"] == stage]
        assert [card["position"] for card in cards] == list(range(len(cards)))
        return [card["name"] for card in cards]

    return names


@pytest.fixture
def status_of(db):
    def status(contact: dict) -> str:
        row = queries.contact(db, contact["id"])
        assert row is not None
        return row["status"]

    return status


@pytest.fixture
def history_of(db):
    return lambda deal: [
        (row["from_stage"], row["to_stage"])
        for row in sorted(queries.stage_changes_of(db, [deal["id"]]), key=lambda r: r["id"])
    ]


@pytest.fixture
def count(db):
    return lambda table: queries.count(db, table)
