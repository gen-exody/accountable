"""The five tables."""

from datetime import UTC, datetime

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    MetaData,
    String,
    Table,
    TypeDecorator,
)

from accountable import clock
from accountable.choices import FIRST_STAGE, FIRST_STATUS


class UtcDateTime(TypeDecorator):
    """Stores times in UTC and gives them back with their time zone, which SQLite doesn't keep."""

    impl = DateTime
    cache_ok = True

    def process_bind_param(self, value: datetime | None, dialect):
        if value is None:
            return None
        if value.tzinfo is None:
            raise ValueError("A time needs a time zone")
        return value.astimezone(UTC).replace(tzinfo=None)

    def process_result_value(self, value: datetime | None, dialect):
        return None if value is None else value.replace(tzinfo=UTC)


metadata = MetaData()


def _table(name: str, *columns: Column) -> Table:
    # AUTOINCREMENT, so the address of a deleted record never opens a newer one
    return Table(
        name,
        metadata,
        Column("id", Integer, primary_key=True),
        *columns,
        Column("created_at", UtcDateTime, nullable=False, default=lambda: clock.now()),
        sqlite_autoincrement=True,
    )


def _link(name: str, table: str, required: bool = False) -> Column:
    return Column(name, Integer, ForeignKey(f"{table}.id"), nullable=not required, index=True)


organizations = _table(
    "organizations",
    Column("name", String, nullable=False),
    Column("website", String),
    Column("industry", String),
    Column("notes", String),
)

contacts = _table(
    "contacts",
    Column("name", String, nullable=False),
    Column("email", String),
    Column("phone", String),
    Column("job_title", String),
    Column("status", String, nullable=False, default=FIRST_STATUS),
    _link("organization_id", "organizations"),
)

deals = _table(
    "deals",
    Column("name", String, nullable=False),
    _link("organization_id", "organizations"),
    _link("main_contact_id", "contacts"),
    Column("stage", String, nullable=False, index=True),
    # The open stage the deal was in most recently, or New if it was added as Won or Lost
    Column("last_open_stage", String, nullable=False, default=FIRST_STAGE),
    Column("value_cents", Integer, nullable=False),
    Column("probability", Integer, nullable=False),
    # Kept when the deal closes, so it can come back (D5)
    Column("expected_close_date", Date, nullable=False),
    # Only while the deal is closed
    Column("closed_date", Date),
    # The card's place in its column, counting from 0
    Column("position", Integer, nullable=False),
)

activities = _table(
    "activities",
    Column("type", String, nullable=False),
    _link("contact_id", "contacts"),
    _link("deal_id", "deals"),
    Column("description", String, nullable=False),
    Column("happened_at", UtcDateTime, nullable=False),
    Column("follow_up_date", Date),
    Column("done", Boolean, nullable=False, default=False),
)
activities.append_constraint(
    CheckConstraint(activities.c.contact_id.is_(None) != activities.c.deal_id.is_(None), name="contact_or_deal")
)

stage_changes = _table(
    "stage_changes",
    _link("deal_id", "deals", required=True),
    Column("from_stage", String, nullable=False),
    Column("to_stage", String, nullable=False),
    Column("changed_at", UtcDateTime, nullable=False),
)
