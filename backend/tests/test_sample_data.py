"""The sample data (S1 to S5), on the same awkward dates as the dashboard."""

from collections import Counter, defaultdict
from datetime import datetime, timedelta

import pytest

from accountable import clock
from accountable.choices import ACTIVITY_TYPES, CONTACT_STATUSES, OPEN_STAGES, STAGE_NAMES, USUAL_PROBABILITY
from accountable.db import sample_data, setup
from accountable.db.connection import get_engine
from accountable.rules import dashboard
from accountable.schemas import NewContact, NewOrganization
from conftest import TODAY
from test_dashboard import AWKWARD_DATES

DATES = [TODAY, *AWKWARD_DATES]


@pytest.fixture(params=DATES, ids=str)
def today(request, set_today):
    set_today(request.param)
    return request.param


@pytest.fixture
def rows(today):
    return sample_data.build(today, clock.now())


def test_the_counts(rows):
    assert len(rows["organizations"]) == 15
    assert len({organization["industry"] for organization in rows["organizations"]}) >= 6
    assert len(rows["contacts"]) == 40
    assert len(rows["deals"]) == 45
    assert 75 <= len(rows["activities"]) <= 85


def test_every_status_stage_and_type(rows):
    assert {contact["status"] for contact in rows["contacts"]} == set(CONTACT_STATUSES)
    assert {deal["stage"] for deal in rows["deals"]} == set(STAGE_NAMES)
    assert {activity["type"] for activity in rows["activities"]} == set(ACTIVITY_TYPES)


def test_the_people_are_invented(rows):
    emails = [contact["email"] for contact in rows["contacts"]]
    assert all(email.endswith("@example.com") for email in emails)
    assert len(set(emails)) == 40
    assert all(organization["website"].endswith(".example.com") for organization in rows["organizations"])


def test_a_win_in_each_of_the_last_12_months(today, rows):
    setup.seed()
    with get_engine().connect() as db:
        result = dashboard.build(db)
    assert all(month["deals_won"] >= 1 for month in result["months"])
    assert result["figures"]["deals_won_this_month"] == 3


def test_open_deals_close_over_the_next_4_months_and_3_or_4_are_late(today, rows):
    dates = [deal["expected_close_date"] for deal in rows["deals"] if deal["stage"] in OPEN_STAGES]
    late = [day for day in dates if day < today]
    assert len(late) in (3, 4)
    assert max(dates) <= today + timedelta(days=122)
    assert len({(day.year, day.month) for day in dates if day >= today}) >= 3


def test_the_follow_ups(today, rows):
    follow_ups = [row["follow_up_date"] for row in rows["activities"] if row["follow_up_date"] and not row["done"]]
    groups = Counter("overdue" if day < today else "today" if day == today else "later" for day in follow_ups)
    assert groups["overdue"] == 3
    assert groups["today"] >= 2
    assert sum(today < day <= today + timedelta(days=14) for day in follow_ups) >= 4


@pytest.mark.parametrize("hour", [0, 7, 10, 23])
def test_nothing_is_in_the_future(today, set_today, hour):
    now = set_today(today, hour)
    rows = sample_data.build(today, now)
    assert all(row["happened_at"] <= now for row in rows["activities"])
    assert all(row["changed_at"] <= now for row in rows["stage_changes"])
    assert all(row["created_at"] <= now for table in rows.values() for row in table)
    assert all(deal["closed_date"] <= today for deal in rows["deals"] if deal["closed_date"])


def test_its_the_same_every_time(today, set_today, rows):
    assert sample_data.build(today, clock.now()) == rows

    def without_dates(data):
        dates = {"created_at", "happened_at", "changed_at", "follow_up_date", "expected_close_date", "closed_date"}
        return {
            table: [{k: v for k, v in row.items() if k not in dates} for row in rows] for table, rows in data.items()
        }

    later = today + timedelta(days=100)
    assert without_dates(sample_data.build(later, set_today(later))) == without_dates(rows)


def test_every_rule_is_kept(today, rows):
    contacts = {contact["id"]: contact for contact in rows["contacts"]}
    history = defaultdict(list)
    for change in rows["stage_changes"]:
        history[change["deal_id"]].append(change)
    columns = defaultdict(list)

    for deal in rows["deals"]:
        stage, closed = deal["stage"], deal["closed_date"]
        columns[stage].append(deal["position"])
        contact = contacts[deal["main_contact_id"]]
        assert contact["organization_id"] == deal["organization_id"]
        assert 0 <= deal["probability"] <= 100
        assert (closed is None) == (stage in OPEN_STAGES)
        if stage == "Won":
            assert contact["status"] == "Customer"
        if closed:
            assert deal["probability"] == USUAL_PROBABILITY[stage]

        # The stage changes start at New, follow each other in time and lead to the stage the deal is in
        changes = history[deal["id"]]
        assert changes == sorted(changes, key=lambda change: change["changed_at"])
        path = ["New", *(change["to_stage"] for change in changes)]
        assert [change["from_stage"] for change in changes] == path[:-1]
        assert path[-1] == stage
        assert [step for step in path if step in OPEN_STAGES][-1] == deal["last_open_stage"]
        assert all(change["changed_at"] > deal["created_at"] for change in changes)
        if closed:
            assert changes[-1]["changed_at"].astimezone().date() == closed

    assert all(sorted(places) == list(range(len(places))) for places in columns.values())
    for activity in rows["activities"]:
        assert (activity["contact_id"] is None) != (activity["deal_id"] is None)
        assert activity["description"].strip()
        assert activity["follow_up_date"] is not None or not activity["done"]
        if activity["follow_up_date"]:
            assert activity["follow_up_date"] >= activity["happened_at"].astimezone().date()
        if activity["deal_id"]:
            assert activity["happened_at"] > rows["deals"][activity["deal_id"] - 1]["created_at"]


def test_the_fields_pass_the_checks(rows):
    for organization in rows["organizations"]:
        NewOrganization(**{key: organization[key] for key in ("name", "website", "industry", "notes")})
    for contact in rows["contacts"]:
        NewContact(
            **{key: contact[key] for key in ("name", "email", "phone", "job_title", "status", "organization_id")}
        )


def test_no_time_is_without_a_time_zone(rows):
    times = [value for table in rows.values() for row in table for value in row.values() if isinstance(value, datetime)]
    assert times and all(value.tzinfo is not None for value in times)
