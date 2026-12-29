"""Add, edit, move and delete a deal."""

from collections.abc import Mapping
from datetime import date
from typing import Any

from sqlalchemy import Connection

from accountable import clock
from accountable.choices import CUSTOMER, FIRST_STAGE, OPEN_STAGES, USUAL_PROBABILITY, WON
from accountable.db import queries
from accountable.db.tables import contacts, deals, organizations, stage_changes
from accountable.errors import NotFound, RuleBroken
from accountable.rules import activities

TOP = 0


def is_open(stage: str) -> bool:
    return stage in OPEN_STAGES


def is_late(deal: Mapping[str, Any]) -> bool:
    """An open deal that was expected to close before today. One expected today isn't late."""
    return is_open(deal["stage"]) and deal["expected_close_date"] < clock.today()


def present(row: Mapping[str, Any]) -> dict:
    """A deal as the user and the API see it: with one close date, and whether it's late."""
    return {**row, "close_date": row["closed_date"] or row["expected_close_date"], "is_late": is_late(row)}


def list_all(db: Connection, organization_id: int | None = None, main_contact_id: int | None = None) -> list[dict]:
    return [present(row) for row in queries.deal_list(db, organization_id, main_contact_id)]


def _find(db: Connection, deal_id: int) -> dict:
    row = queries.deal(db, deal_id)
    if row is None:
        raise NotFound("deal")
    return present(row)


def get(db: Connection, deal_id: int) -> dict:
    return {
        **_find(db, deal_id),
        "timeline": activities.deal_timeline(db, deal_id),
        "activity_count": queries.activity_count(db, deal_id=deal_id),
    }


def _check_links(db: Connection, values: dict) -> None:
    organization_id = values.get("organization_id")
    if organization_id is not None and not queries.exists(db, organizations, organization_id):
        raise RuleBroken("That organization has been deleted. Pick another one.", "organization_id")
    contact_id = values.get("main_contact_id")
    if contact_id is not None and not queries.exists(db, contacts, contact_id):
        raise RuleBroken("That contact has been deleted. Pick another one.", "main_contact_id")


def _dates(stage: str, close_date: date | None) -> dict:
    """Where the close date the user sees is stored: `closed_date` for a closed deal, otherwise the expected one."""
    if is_open(stage):
        return {"closed_date": None} | ({"expected_close_date": close_date} if close_date else {})
    closed_date = close_date or clock.today()
    if closed_date > clock.today():
        raise RuleBroken("A closed deal's close date can't be later than today.", "close_date")
    return {"closed_date": closed_date}


def _probability(stage: str, chosen: int | None) -> int:
    """Won is always 100% and Lost always 0%, whatever was sent (D3)."""
    return chosen if chosen is not None and is_open(stage) else USUAL_PROBABILITY[stage]


def _make_customer(db: Connection, contact_id: int | None) -> None:
    if contact_id is not None:
        queries.change(db, contacts, contact_id, {"status": CUSTOMER})


def change_stage(
    db: Connection,
    deal: Mapping[str, Any],
    stage: str,
    position: int,
    probability: int | None = None,
    close_date: date | None = None,
) -> None:
    """The one place where a deal's stage changes, on the pipeline and in the form (D2 to D6, D9).

    `position` is the card's place in its new column. `probability` and `close_date` are the user's own, if any.
    """
    changes = {"stage": stage, "position": position, "probability": _probability(stage, probability)}
    changes |= _dates(stage, close_date)
    if is_open(stage):
        changes["last_open_stage"] = stage

    queries.shift_cards(db, deal["stage"], deal["position"] + 1, -1)
    queries.shift_cards(db, stage, position, +1)
    queries.change(db, deals, deal["id"], changes)
    queries.add(
        db,
        stage_changes,
        {"deal_id": deal["id"], "from_stage": deal["stage"], "to_stage": stage, "changed_at": clock.now()},
    )
    if stage == WON:
        _make_customer(db, deal["main_contact_id"])


def add(db: Connection, values: dict) -> dict:
    """The new deal goes to the top of its column (P6). Adding one isn't a change of stage, so it has no entry (T2)."""
    values = dict(values)
    _check_links(db, values)
    stage = values.setdefault("stage", FIRST_STAGE)
    close_date = values.pop("close_date")
    values["probability"] = _probability(stage, values.get("probability"))
    values |= {"expected_close_date": close_date} | _dates(stage, close_date)
    values["last_open_stage"] = stage if is_open(stage) else FIRST_STAGE

    queries.shift_cards(db, stage, TOP, +1)
    deal_id = queries.add(db, deals, {**values, "position": TOP})
    if stage == WON:
        _make_customer(db, values.get("main_contact_id"))
    return _find(db, deal_id)


def edit(db: Connection, deal_id: int, changes: dict) -> dict:
    deal = _find(db, deal_id)
    changes = dict(changes)
    _check_links(db, changes)
    stage = changes.pop("stage", deal["stage"])
    probability = changes.pop("probability", None)
    close_date = changes.pop("close_date", None)

    if stage == deal["stage"]:
        if probability is not None:
            changes["probability"] = _probability(stage, probability)
        if close_date is not None:
            changes |= _dates(stage, close_date)
        queries.change(db, deals, deal_id, changes)
        main_contact_id = changes.get("main_contact_id", deal["main_contact_id"])
        if stage == WON and main_contact_id != deal["main_contact_id"]:
            _make_customer(db, main_contact_id)
    else:
        queries.change(db, deals, deal_id, changes)
        change_stage(db, {**deal, **changes}, stage, TOP, probability, close_date)
    return _find(db, deal_id)


def move(db: Connection, deal_id: int, stage: str, before_deal_id: int | None) -> dict:
    """Puts a card above another one, or at the end of the column when there's none."""
    deal = _find(db, deal_id)
    if before_deal_id == deal_id:
        raise RuleBroken("A card can't go above itself.")
    if before_deal_id is None:
        position = queries.column_length(db, stage)
    else:
        below = queries.deal(db, before_deal_id)
        if below is None or below["stage"] != stage:
            raise RuleBroken("The board has changed since you opened it, so the card wasn't moved. Try again.")
        position = below["position"]

    if stage != deal["stage"]:
        change_stage(db, deal, stage, position)
        return _find(db, deal_id)

    # The card leaves its place first, so the ones below it move up
    if position > deal["position"]:
        position -= 1
    if position != deal["position"]:
        queries.shift_cards(db, stage, deal["position"] + 1, -1)
        queries.shift_cards(db, stage, position, +1)
        queries.change(db, deals, deal_id, {"position": position})
    return _find(db, deal_id)


def delete(db: Connection, deal_id: int) -> None:
    """Its activities and stage changes go too. Its organization and main contact stay (X3)."""
    deal = _find(db, deal_id)
    queries.remove_history(db, deal_id)
    queries.remove(db, deals, deal_id)
    queries.shift_cards(db, deal["stage"], deal["position"] + 1, -1)
