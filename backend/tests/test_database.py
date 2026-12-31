"""The first start, `seed`, `clear`, and the links between tables."""

import subprocess
import sys

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import insert, inspect
from sqlalchemy.exc import IntegrityError

from accountable import settings
from accountable.commands import main
from accountable.db import connection, queries, sample_data
from accountable.db.connection import get_engine
from accountable.db.tables import activities, contacts, deals, metadata, organizations, stage_changes
from accountable.main import app
from accountable.rules import organizations as rules
from conftest import ADDRESS, TODAY


def counts() -> dict[str, int]:
    with get_engine().connect() as db:
        return {table.name: queries.count(db, table) for table in metadata.sorted_tables}


def start_and_stop() -> None:
    with TestClient(app):
        pass
    connection.get_engine().dispose()


def test_the_tests_arent_using_the_real_file(database):
    assert settings.database_path() == database != settings.DEFAULT_DATABASE
    assert str(get_engine().url).endswith(str(database))


def test_the_first_start_loads_the_sample_data(database):
    assert not database.exists()
    start_and_stop()
    assert counts()["deals"] == 45


def test_later_starts_leave_the_data_alone():
    start_and_stop()
    with get_engine().begin() as db:
        rules.add(db, {"name": "Added by hand"})
        rules.delete(db, 1)
    before = counts()
    start_and_stop()
    assert counts() == before
    with get_engine().connect() as db:
        assert "Added by hand" in [row["name"] for row in queries.organization_list(db)]


def test_an_interrupted_first_start_leaves_nothing_and_the_next_one_works(monkeypatch):
    with monkeypatch.context() as patch:
        # The tables are created and most rows loaded by the time this fails
        build = sample_data.build
        patch.setattr(sample_data, "build", lambda *args: {**build(*args), "stage_changes": [{"deal_id": 1}]})
        with pytest.raises(Exception, match="stage_changes|required"):
            start_and_stop()
    with get_engine().connect() as db:
        assert inspect(db).get_table_names() == []
    start_and_stop()
    assert counts()["stage_changes"] > 45


def test_a_cleared_database_stays_empty():
    start_and_stop()
    assert main(["clear"]) == 0
    assert set(counts().values()) == {0}
    start_and_stop()
    assert set(counts().values()) == {0}


def test_clear_works_before_the_first_start():
    assert main(["clear"]) == 0
    start_and_stop()
    assert set(counts().values()) == {0}


def test_seed_replaces_everything():
    main(["clear"])
    with get_engine().begin() as db:
        rules.add(db, {"name": "Added by hand"})
    assert main(["seed"]) == 0
    assert counts()["organizations"] == 15
    with get_engine().connect() as db:
        assert "Added by hand" not in [row["name"] for row in queries.organization_list(db)]


def test_seed_works_while_the_app_is_running(database):
    """Another process does it while this one has a connection open, as with `npm run seed`."""
    with TestClient(app, ADDRESS) as client:
        client.delete("/api/organizations/1")
        assert len(client.get("/api/organizations").json()) == 14
        done = subprocess.run(
            [sys.executable, "-I", "-m", "accountable.commands", "seed"], check=False, capture_output=True, text=True
        )
        assert done.returncode == 0, done.stderr
        assert "fresh sample data" in done.stdout
        assert len(client.get("/api/organizations").json()) == 15


def test_an_unknown_command_changes_nothing():
    start_and_stop()
    before = counts()
    assert main(["drop"]) == 2
    assert main([]) == 2
    assert counts() == before


@pytest.mark.parametrize(
    ("table", "values"),
    [
        (contacts, {"name": "Maya Chen", "organization_id": 999}),
        (activities, {"type": "Note", "description": "Called", "contact_id": 999}),
        (activities, {"type": "Note", "description": "Called", "deal_id": 999}),
        (stage_changes, {"deal_id": 999, "from_stage": "New", "to_stage": "Won"}),
        (deals, {"name": "Dock cameras", "main_contact_id": 999}),
    ],
    ids=["contact", "activity on a contact", "activity on a deal", "stage change", "deal"],
)
def test_a_link_to_a_missing_record_is_refused(db, table, values):
    from accountable import clock

    times = {name: clock.now() for name in ("happened_at", "changed_at") if name in table.c}
    needed = {"stage": "New", "value_cents": 1, "probability": 1, "expected_close_date": TODAY, "position": 0}
    needed = needed if table is deals else {}
    with pytest.raises(IntegrityError, match="FOREIGN KEY"):
        db.execute(insert(table).values(**times, **needed, **values))


def test_every_new_connection_enforces_links(db):
    """Two connections at once, so neither is the one that created the tables."""
    metadata.create_all(db)
    db.commit()
    with get_engine().connect() as first, get_engine().connect() as second:
        for other in (first, second):
            with pytest.raises(IntegrityError, match="FOREIGN KEY"):
                other.execute(insert(contacts).values(name="Maya Chen", organization_id=999))
            other.rollback()


def test_an_activity_needs_exactly_one_link(db, make):
    from accountable import clock

    values = {"type": "Note", "description": "Called", "happened_at": clock.now()}
    contact, deal = make.contact(), make.deal()
    for links in ({}, {"contact_id": contact["id"], "deal_id": deal["id"]}):
        with pytest.raises(IntegrityError, match="contact_or_deal"):
            db.execute(insert(activities).values(**values, **links))


def test_a_deleted_records_number_isnt_used_again(db):
    first = rules.add(db, {"name": "Harbor Foods"})
    rules.delete(db, first["id"])
    assert rules.add(db, {"name": "Tidewater Marine"})["id"] > first["id"]
    assert queries.count(db, organizations) == 1
