"""Reading and writing rows. Nothing here knows the business rules."""

from collections.abc import Iterable
from typing import Any

from sqlalchemy import Connection, RowMapping, Select, Table, and_, delete, func, or_, select, update

from accountable.choices import OPEN_STAGES
from accountable.db.tables import activities, contacts, deals, organizations, stage_changes

Values = dict[str, Any]


# Any table


def add(db: Connection, table: Table, values: Values) -> int:
    return db.execute(table.insert().values(**values)).inserted_primary_key[0]


def change(db: Connection, table: Table, record_id: int, values: Values) -> None:
    if values:
        db.execute(update(table).where(table.c.id == record_id).values(**values))


def remove(db: Connection, table: Table, record_id: int) -> None:
    db.execute(delete(table).where(table.c.id == record_id))


def exists(db: Connection, table: Table, record_id: int) -> bool:
    return db.execute(select(table.c.id).where(table.c.id == record_id)).first() is not None


def count(db: Connection, table: Table) -> int:
    return db.execute(select(func.count()).select_from(table)).scalar_one()


def _all(db: Connection, query: Select) -> list[RowMapping]:
    return list(db.execute(query).mappings())


def _first(db: Connection, query: Select) -> RowMapping | None:
    return db.execute(query).mappings().first()


# Organizations


def _organizations() -> Select:
    contact_count = (
        select(func.count()).select_from(contacts).where(contacts.c.organization_id == organizations.c.id)
    )
    open_deal_count = (
        select(func.count())
        .select_from(deals)
        .where(deals.c.organization_id == organizations.c.id, deals.c.stage.in_(OPEN_STAGES))
    )
    return select(
        organizations,
        contact_count.scalar_subquery().label("contact_count"),
        open_deal_count.scalar_subquery().label("open_deal_count"),
    )


def organization_list(db: Connection) -> list[RowMapping]:
    return _all(db, _organizations().order_by(func.lower(organizations.c.name), organizations.c.id))


def organization(db: Connection, organization_id: int) -> RowMapping | None:
    return _first(db, _organizations().where(organizations.c.id == organization_id))


def unlink_organization(db: Connection, organization_id: int) -> None:
    for table in (contacts, deals):
        db.execute(update(table).where(table.c.organization_id == organization_id).values(organization_id=None))


# Contacts


def _contacts() -> Select:
    return select(contacts, organizations.c.name.label("organization_name")).outerjoin(
        organizations, contacts.c.organization_id == organizations.c.id
    )


def contact_list(db: Connection, organization_id: int | None = None) -> list[RowMapping]:
    query = _contacts().order_by(func.lower(contacts.c.name), contacts.c.id)
    if organization_id is not None:
        query = query.where(contacts.c.organization_id == organization_id)
    return _all(db, query)


def contact(db: Connection, contact_id: int) -> RowMapping | None:
    return _first(db, _contacts().where(contacts.c.id == contact_id))


def unlink_contact(db: Connection, contact_id: int) -> None:
    db.execute(update(deals).where(deals.c.main_contact_id == contact_id).values(main_contact_id=None))
    db.execute(delete(activities).where(activities.c.contact_id == contact_id))


# Deals


def _deals() -> Select:
    return (
        select(
            deals,
            organizations.c.name.label("organization_name"),
            contacts.c.name.label("main_contact_name"),
        )
        .outerjoin(organizations, deals.c.organization_id == organizations.c.id)
        .outerjoin(contacts, deals.c.main_contact_id == contacts.c.id)
    )


def deal_list(
    db: Connection, organization_id: int | None = None, main_contact_id: int | None = None
) -> list[RowMapping]:
    query = _deals().order_by(deals.c.stage, deals.c.position)
    if organization_id is not None:
        query = query.where(deals.c.organization_id == organization_id)
    if main_contact_id is not None:
        query = query.where(deals.c.main_contact_id == main_contact_id)
    return _all(db, query)


def deal(db: Connection, deal_id: int) -> RowMapping | None:
    return _first(db, _deals().where(deals.c.id == deal_id))


def column_length(db: Connection, stage: str) -> int:
    return db.execute(select(func.count()).select_from(deals).where(deals.c.stage == stage)).scalar_one()


def shift_cards(db: Connection, stage: str, start: int, by: int) -> None:
    """Moves the cards from a place downwards along by one, up or down."""
    db.execute(
        update(deals)
        .where(deals.c.stage == stage, deals.c.position >= start)
        .values(position=deals.c.position + by)
    )


def remove_history(db: Connection, deal_id: int) -> None:
    for table in (activities, stage_changes):
        db.execute(delete(table).where(table.c.deal_id == deal_id))


# Activities and stage changes


def _activities() -> Select:
    return (
        select(activities, contacts.c.name.label("contact_name"), deals.c.name.label("deal_name"))
        .outerjoin(contacts, activities.c.contact_id == contacts.c.id)
        .outerjoin(deals, activities.c.deal_id == deals.c.id)
    )


def _stage_changes() -> Select:
    return select(stage_changes, deals.c.name.label("deal_name")).join(deals, stage_changes.c.deal_id == deals.c.id)


def activity(db: Connection, activity_id: int) -> RowMapping | None:
    return _first(db, _activities().where(activities.c.id == activity_id))


def activity_count(db: Connection, *, contact_id: int | None = None, deal_id: int | None = None) -> int:
    """Only those logged on the contact or deal itself."""
    query = select(func.count()).select_from(activities)
    if contact_id is not None:
        query = query.where(activities.c.contact_id == contact_id)
    if deal_id is not None:
        query = query.where(activities.c.deal_id == deal_id)
    return db.execute(query).scalar_one()


def activities_of(
    db: Connection, *, contact_id: int | None = None, deal_ids: Iterable[int] = ()
) -> list[RowMapping]:
    """Those logged on a contact, together with those logged on any of the deals."""
    on_the_deals = activities.c.deal_id.in_(list(deal_ids))
    if contact_id is None:
        return _all(db, _activities().where(on_the_deals))
    return _all(db, _activities().where(or_(activities.c.contact_id == contact_id, on_the_deals)))


def stage_changes_of(db: Connection, deal_ids: Iterable[int]) -> list[RowMapping]:
    return _all(db, _stage_changes().where(stage_changes.c.deal_id.in_(list(deal_ids))))


def newest_activities(db: Connection, limit: int) -> list[RowMapping]:
    newest = _activities().order_by(
        activities.c.happened_at.desc(), activities.c.created_at.desc(), activities.c.id.desc()
    )
    return _all(db, newest.limit(limit))


def newest_stage_changes(db: Connection, limit: int) -> list[RowMapping]:
    newest = _stage_changes().order_by(
        stage_changes.c.changed_at.desc(), stage_changes.c.created_at.desc(), stage_changes.c.id.desc()
    )
    return _all(db, newest.limit(limit))


def open_follow_ups(db: Connection) -> list[RowMapping]:
    return _all(
        db,
        _activities()
        .where(and_(activities.c.follow_up_date.is_not(None), activities.c.done.is_(False)))
        .order_by(activities.c.follow_up_date, activities.c.happened_at, activities.c.id),
    )
