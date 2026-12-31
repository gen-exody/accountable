"""Log, edit and delete activities, and build timelines."""

from collections.abc import Iterable, Mapping
from datetime import datetime, timedelta
from typing import Any

from sqlalchemy import Connection

from accountable import clock
from accountable.choices import ACTIVITY_TYPES
from accountable.db import queries
from accountable.db.tables import activities, contacts, deals
from accountable.errors import NotFound, RuleBroken

# The clocks of the browser and the backend can differ slightly, such as with Chrome in Windows and the backend in WSL
CLOCK_DIFFERENCE = timedelta(minutes=5)


def _link(row: Mapping[str, Any], kind: str) -> dict | None:
    record_id = row.get(f"{kind}_id")
    return None if record_id is None else {"id": record_id, "name": row[f"{kind}_name"]}


def activity_entry(row: Mapping[str, Any]) -> dict:
    follow_up_date = row["follow_up_date"]
    return {
        "kind": "activity",
        "id": row["id"],
        "at": row["happened_at"],
        "contact": _link(row, "contact"),
        "deal": _link(row, "deal"),
        "type": row["type"],
        "description": row["description"],
        "follow_up_date": follow_up_date,
        "done": row["done"],
        "is_overdue": follow_up_date is not None and not row["done"] and follow_up_date < clock.today(),
    }


def _stage_change_entry(row: Mapping[str, Any]) -> dict:
    return {
        "kind": "stage_change",
        "id": row["id"],
        "at": row["changed_at"],
        "contact": None,
        "deal": _link(row, "deal"),
        "from_stage": row["from_stage"],
        "to_stage": row["to_stage"],
    }


def _newest_first(activity_rows: Iterable[Mapping], stage_change_rows: Iterable[Mapping]) -> list[dict]:
    """Two entries with the same time are in the order they were recorded."""
    entries = [((row["happened_at"], row["created_at"], row["id"]), activity_entry(row)) for row in activity_rows]
    entries += [
        ((row["changed_at"], row["created_at"], row["id"]), _stage_change_entry(row)) for row in stage_change_rows
    ]
    return [entry for _, entry in sorted(entries, key=lambda item: item[0], reverse=True)]


def deal_timeline(db: Connection, deal_id: int) -> list[dict]:
    return _newest_first(queries.activities_of(db, deal_ids=[deal_id]), queries.stage_changes_of(db, [deal_id]))


def contact_timeline(db: Connection, contact_id: int) -> list[dict]:
    """Includes everything from the deals where they're the main contact now (T3)."""
    deal_ids = [deal["id"] for deal in queries.deal_list(db, main_contact_id=contact_id)]
    return _newest_first(
        queries.activities_of(db, contact_id=contact_id, deal_ids=deal_ids), queries.stage_changes_of(db, deal_ids)
    )


def recent(db: Connection, limit: int) -> list[dict]:
    return _newest_first(queries.newest_activities(db, limit), queries.newest_stage_changes(db, limit))[:limit]


def _find(db: Connection, activity_id: int) -> dict:
    row = queries.activity(db, activity_id)
    if row is None:
        raise NotFound("activity")
    return dict(row)


def _check_time(happened_at: datetime | None) -> None:
    if happened_at is not None and happened_at > clock.now() + CLOCK_DIFFERENCE:
        raise RuleBroken("This can't be in the future. Use the follow-up date for plans.", "happened_at")


def _settle_done(follow_up_date: Any, done: bool) -> bool:
    """Only a follow-up can be done, so removing its date clears that too."""
    return done and follow_up_date is not None


def add(db: Connection, values: dict) -> dict:
    values = {"type": ACTIVITY_TYPES[0], **values}
    contact_id, deal_id = values.get("contact_id"), values.get("deal_id")
    if (contact_id is None) == (deal_id is None):
        raise RuleBroken("Log the activity on a contact or on a deal.")
    if contact_id is not None and not queries.exists(db, contacts, contact_id):
        raise RuleBroken("That contact has been deleted.", "contact_id")
    if deal_id is not None and not queries.exists(db, deals, deal_id):
        raise RuleBroken("That deal has been deleted.", "deal_id")
    _check_time(values["happened_at"])
    values["done"] = _settle_done(values.get("follow_up_date"), values.get("done", False))
    return activity_entry(_find(db, queries.add(db, activities, values)))


def edit(db: Connection, activity_id: int, changes: dict) -> dict:
    activity = _find(db, activity_id)
    _check_time(changes.get("happened_at"))
    merged = {**activity, **changes}
    changes = {**changes, "done": _settle_done(merged["follow_up_date"], merged["done"])}
    queries.change(db, activities, activity_id, changes)
    return activity_entry(_find(db, activity_id))


def delete(db: Connection, activity_id: int) -> None:
    _find(db, activity_id)
    queries.remove(db, activities, activity_id)
