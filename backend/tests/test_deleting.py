"""What goes with a deleted record and what stays (X1 to X4)."""

import pytest

from accountable.db import queries
from accountable.db.connection import get_engine
from accountable.db.tables import activities as activities_table
from accountable.db.tables import contacts as contacts_table
from accountable.db.tables import deals as deals_table
from accountable.db.tables import metadata, stage_changes
from accountable.db.tables import organizations as organizations_table
from accountable.errors import NotFound
from accountable.rules import activities, contacts, deals, organizations
from conftest import days


def test_an_organization_leaves_its_contacts_and_deals(db, make, count):
    organization, other = make.organization(), make.organization("Tidewater Marine")
    contact = make.contact(organization_id=organization["id"])
    make.contact("Greta Olsen", organization_id=other["id"])
    deal = make.deal(organization_id=organization["id"], main_contact_id=contact["id"])
    make.activity(contact_id=contact["id"])

    # The message: "Its 1 contacts and 1 deals stay"
    record = organizations.get(db, organization["id"])
    assert (len(record["contacts"]), len(record["deals"])) == (1, 1)

    organizations.delete(db, organization["id"])
    assert (count(organizations_table), count(contacts_table), count(deals_table), count(activities_table)) == (
        1,
        2,
        1,
        1,
    )
    assert contacts.get(db, contact["id"])["organization_id"] is None
    assert contacts.get(db, contact["id"])["organization_name"] is None
    assert deals.get(db, deal["id"])["organization_id"] is None
    assert deals.get(db, deal["id"])["main_contact_id"] == contact["id"]
    assert len(organizations.get(db, other["id"])["contacts"]) == 1


def test_a_contact_takes_their_own_activities(db, make, count):
    contact = make.contact()
    deal = make.deal(main_contact_id=contact["id"])
    for _ in range(3):
        make.activity(contact_id=contact["id"], follow_up_date=days(1))
    on_the_deal = make.activity(deal_id=deal["id"])

    # The message: "3 activities will be deleted too. 1 deals stay". The deal's own activity isn't counted.
    record = contacts.get(db, contact["id"])
    assert (record["activity_count"], len(record["deals"]), len(record["timeline"])) == (3, 1, 4)

    contacts.delete(db, contact["id"])
    assert (count(contacts_table), count(activities_table)) == (0, 1)
    kept = deals.get(db, deal["id"])
    assert (kept["main_contact_id"], kept["main_contact_name"]) == (None, None)
    assert [entry["id"] for entry in kept["timeline"]] == [on_the_deal["id"]]


def test_a_deal_takes_its_activities_and_history(db, make, count):
    organization, contact = make.organization(), make.contact()
    deal = make.deal(organization_id=organization["id"], main_contact_id=contact["id"])
    other = make.deal("Barn sensors")
    deals.move(db, deal["id"], "Won", None)
    deals.move(db, other["id"], "Lost", None)
    make.activity(deal_id=deal["id"])
    make.activity(contact_id=contact["id"])
    assert deals.get(db, deal["id"])["activity_count"] == 1

    deals.delete(db, deal["id"])
    assert (count(organizations_table), count(contacts_table), count(deals_table)) == (1, 1, 1)
    assert (count(activities_table), count(stage_changes)) == (1, 1)


def test_an_activity_takes_its_follow_up(db, make, count):
    contact = make.contact()
    activity = make.activity(contact_id=contact["id"], follow_up_date=days(1))
    activities.delete(db, activity["id"])
    assert count(activities_table) == 0
    assert queries.open_follow_ups(db) == []
    assert count(contacts_table) == 1


@pytest.mark.parametrize("rules", [organizations, contacts, deals, activities])
def test_a_missing_record(db, rules):
    with pytest.raises(NotFound):
        rules.delete(db, 999)


@pytest.mark.parametrize("rules", [organizations, contacts, deals])
def test_nothing_changes_when_a_delete_fails_partway(make, db, rules, monkeypatch):
    organization = make.organization()
    contact = make.contact(organization_id=organization["id"])
    deal = make.deal(organization_id=organization["id"], main_contact_id=contact["id"])
    make.activity(contact_id=contact["id"])
    make.activity(deal_id=deal["id"])
    db.commit()

    def everything():
        with get_engine().connect() as other:
            return {table.name: other.execute(table.select()).all() for table in metadata.sorted_tables}

    before = everything()

    def fail(*_):
        raise RuntimeError("The power went out")

    # The links are already cleared by the time the record itself is deleted
    monkeypatch.setattr(queries, "remove", fail)
    record = {organizations: organization, contacts: contact, deals: deal}[rules]
    with pytest.raises(RuntimeError), get_engine().begin() as transaction:
        rules.delete(transaction, record["id"])
    assert everything() == before
