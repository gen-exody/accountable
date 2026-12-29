"""Add, edit and delete a contact."""

from sqlalchemy import Connection

from accountable.db import queries
from accountable.db.tables import contacts, organizations
from accountable.errors import NotFound, RuleBroken
from accountable.rules import activities, deals


def list_all(db: Connection, organization_id: int | None = None) -> list[dict]:
    return [dict(row) for row in queries.contact_list(db, organization_id)]


def _find(db: Connection, contact_id: int) -> dict:
    row = queries.contact(db, contact_id)
    if row is None:
        raise NotFound("contact")
    return dict(row)


def get(db: Connection, contact_id: int) -> dict:
    return {
        **_find(db, contact_id),
        "deals": deals.list_all(db, main_contact_id=contact_id),
        "timeline": activities.contact_timeline(db, contact_id),
        "activity_count": queries.activity_count(db, contact_id=contact_id),
    }


def _check(db: Connection, values: dict) -> None:
    organization_id = values.get("organization_id")
    if organization_id is not None and not queries.exists(db, organizations, organization_id):
        raise RuleBroken("That organization has been deleted. Pick another one.", "organization_id")


def add(db: Connection, values: dict) -> dict:
    _check(db, values)
    return _find(db, queries.add(db, contacts, values))


def edit(db: Connection, contact_id: int, changes: dict) -> dict:
    _find(db, contact_id)
    _check(db, changes)
    queries.change(db, contacts, contact_id, changes)
    return _find(db, contact_id)


def delete(db: Connection, contact_id: int) -> None:
    """Their activities go too. Their deals stay, with no main contact (X2)."""
    _find(db, contact_id)
    queries.unlink_contact(db, contact_id)
    queries.remove(db, contacts, contact_id)
