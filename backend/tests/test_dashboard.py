"""Each figure and list, against a small set of records with totals worked out by hand."""

from datetime import date, datetime, timedelta

import pytest

from accountable import clock
from accountable.rules import activities, dashboard, deals
from conftest import TODAY, days

AWKWARD_DATES = [
    date(2027, 1, 1),
    date(2027, 1, 31),
    date(2027, 2, 28),
    date(2028, 2, 29),
    date(2027, 3, 1),
    date(2027, 3, 31),
    date(2027, 4, 30),
    date(2027, 12, 1),
    date(2027, 12, 31),
]


@pytest.fixture
def build(db):
    return lambda: dashboard.build(db)


@pytest.fixture
def won(make):
    return lambda dollars, day: make.deal(stage="Won", value_cents=dollars * 100, close_date=day)


def by_stage(figures: list[dict], key="value_cents") -> dict:
    return {figure["stage"]: figure[key] for figure in figures}


class TestFigures:
    def test_this_month_and_last_month(self, build, won, make):
        won(1_000, date(2026, 12, 1))
        won(200, date(2026, 12, 28))
        won(30, date(2026, 11, 30))
        won(4, date(2026, 11, 1))
        won(5_000, date(2026, 10, 31))
        won(5_000, date(2025, 12, 28))
        make.deal(stage="Lost", close_date=TODAY)
        figures = build()["figures"]
        assert (figures["revenue_this_month_cents"], figures["deals_won_this_month"]) == (120_000, 2)
        assert (figures["revenue_last_month_cents"], figures["deals_won_last_month"]) == (3_400, 2)

    def test_the_open_pipeline_and_expected_revenue(self, build, won, make):
        make.deal(value_cents=1_001, probability=10)  # 100.1 cents
        make.deal(value_cents=2_003, probability=25, stage="Qualified")  # 500.75
        make.deal(value_cents=10_033, probability=50, stage="Proposal")  # 5016.5
        won(9_999, TODAY)
        make.deal(stage="Lost", close_date=TODAY)
        figures = build()["figures"]
        assert (figures["open_pipeline_cents"], figures["open_deal_count"]) == (13_037, 3)
        # 5617.35, added up before the part of a cent is dropped
        assert figures["expected_revenue_cents"] == 5_617

    def test_the_last_12_months(self, build, won):
        won(100, date(2026, 1, 1))
        won(20, date(2026, 1, 31))
        won(3, date(2026, 12, 28))
        won(999, date(2025, 12, 31))
        months = build()["months"]
        assert [month["month"] for month in months] == [f"2026-{month:02}" for month in range(1, 13)]
        assert months[0] == {"month": "2026-01", "revenue_cents": 12_000, "deals_won": 2}
        assert months[11] == {"month": "2026-12", "revenue_cents": 300, "deals_won": 1}
        assert sum(month["deals_won"] for month in months) == 3

    def test_a_won_deal_counts_in_the_month_of_its_edited_date(self, db, build, won):
        deal = won(100, TODAY)
        deals.edit(db, deal["id"], {"close_date": date(2026, 11, 30)})
        dashboard = build()
        assert dashboard["figures"]["deals_won_this_month"] == 0
        assert dashboard["months"][10]["deals_won"] == 1

    def test_the_funnel(self, db, build, make):
        def deal(cents, *stages, **values):
            record = make.deal(value_cents=cents, **values)
            for stage in stages:
                deals.move(db, record["id"], stage, None)

        deal(1)  # Open in New
        deal(10, "Qualified", "Proposal")  # Open in Proposal
        deal(100, "Won")  # Won straight from New, so it skipped three stages
        deal(1_000, "Qualified", "Lost")  # Lost from Qualified
        deal(10_000, stage="Lost", close_date=TODAY)  # Added as Lost
        deal(100_000, "Negotiation", "Won", "Qualified")  # Reopened, so it counts up to where it is now
        deal(1_000_000, stage="Won", close_date=TODAY)  # Added as Won
        deal(10_000_000, "Proposal", "Won", "Lost")  # Won, then lost: Proposal was its last open stage
        funnel = build()["funnel"]
        assert [step["stage"] for step in funnel] == ["New", "Qualified", "Proposal", "Negotiation", "Won"]
        assert by_stage(funnel) == {
            "New": 11_111_111,
            "Qualified": 11_101_110,
            "Proposal": 11_000_110,
            "Negotiation": 1_000_100,
            "Won": 1_000_100,
        }

    def test_the_open_pipeline_by_stage(self, build, make, won):
        make.deal(value_cents=10_000)
        make.deal(value_cents=5_000, probability=50)
        make.deal(value_cents=40_000, stage="Negotiation")
        won(1, TODAY)
        stages = build()["open_by_stage"]
        assert by_stage(stages) == {"New": 15_000, "Qualified": 0, "Proposal": 0, "Negotiation": 40_000}
        assert by_stage(stages, "expected_revenue_cents") == {
            "New": 3_500,
            "Qualified": 0,
            "Proposal": 0,
            "Negotiation": 30_000,
        }
        assert by_stage(stages, "deal_count") == {"New": 2, "Qualified": 0, "Proposal": 0, "Negotiation": 1}


class TestLists:
    def test_needs_attention(self, db, build, make):
        contact, deal = make.contact(), make.deal()
        for number in (3, -2, 0, 1, -5):
            make.activity(f"{number} days", contact_id=contact["id"], follow_up_date=days(number))
        make.activity("On a deal, today", deal_id=deal["id"], follow_up_date=days(0))
        make.activity("Done", contact_id=contact["id"], follow_up_date=days(-3), done=True)
        make.activity("No follow-up", contact_id=contact["id"])
        make.deal("3 days late", close_date=days(-3))
        make.deal("10 days late", close_date=days(-10))
        make.deal("Expected today", close_date=days(0))
        make.deal("Won", stage="Won", close_date=days(-4))

        result = build()

        def names(group):
            return [
                item["activity"]["description"] if item["kind"] == "follow_up" else item["deal"]["name"]
                for item in group
            ]

        attention = result["attention"]
        assert names(attention["overdue"]) == ["10 days late", "-5 days", "3 days late", "-2 days"]
        assert names(attention["today"]) == ["0 days", "On a deal, today"]
        assert names(attention["coming_up"]) == ["1 days", "3 days"]
        assert (result["due_today"], result["overdue"], result["late"]) == (2, 2, 2)
        assert [item["date"] for item in attention["overdue"]] == [days(-10), days(-5), days(-3), days(-2)]

    def test_a_follow_up_leaves_when_its_done_and_comes_back(self, db, build, make):
        activity = make.activity(contact_id=make.contact()["id"], follow_up_date=days(0))
        activities.edit(db, activity["id"], {"done": True})
        assert (build()["due_today"], build()["attention"]["today"]) == (0, [])
        activities.edit(db, activity["id"], {"done": False})
        assert build()["due_today"] == 1

    def test_a_late_deal_leaves_when_its_closed_or_gets_a_later_date(self, db, build, make):
        first, second = make.deal(close_date=days(-1)), make.deal(close_date=days(-1))
        assert build()["late"] == 2
        deals.move(db, first["id"], "Lost", None)
        deals.edit(db, second["id"], {"close_date": days(0)})
        assert (build()["late"], build()["attention"]["overdue"]) == (0, [])

    def test_the_10_newest_entries(self, db, build, make):
        contact, deal = make.contact(), make.deal()
        for number in range(1, 13):
            make.activity(f"{number}", contact_id=contact["id"], happened_at=clock.now() - timedelta(hours=number))
        deals.move(db, deal["id"], "Qualified", None)
        recent = build()["recent"]
        assert [entry.get("description", "Moved") for entry in recent] == ["Moved", *map(str, range(1, 10))]
        assert recent[0]["deal"] == {"id": deal["id"], "name": "Dock cameras"}
        assert recent[1]["contact"] == {"id": contact["id"], "name": "Maya Chen"}

    def test_nothing_at_all(self, build, make):
        empty = build()
        assert empty["is_empty"]
        assert (empty["due_today"], empty["overdue"], empty["late"]) == (0, 0, 0)
        assert empty["attention"] == {"overdue": [], "today": [], "coming_up": []}
        assert set(empty["figures"].values()) == {0}
        assert len(empty["months"]) == 12
        assert empty["recent"] == []
        make.organization()
        assert not build()["is_empty"]


@pytest.mark.parametrize("today", AWKWARD_DATES, ids=str)
def test_awkward_dates(build, won, make, set_today, today):
    set_today(today)
    first_of_month = today.replace(day=1)
    end_of_last_month = first_of_month - timedelta(days=1)
    won(1, today)
    won(10, end_of_last_month)
    won(100, end_of_last_month.replace(day=1))
    won(1_000, end_of_last_month.replace(day=1) - timedelta(days=1))
    contact = make.contact()
    for number in (-1, 0, 1):
        make.activity(contact_id=contact["id"], follow_up_date=today + timedelta(days=number))
        make.deal(close_date=today + timedelta(days=number))

    result = build()
    figures = result["figures"]
    assert (figures["revenue_this_month_cents"], figures["deals_won_this_month"]) == (100, 1)
    assert (figures["revenue_last_month_cents"], figures["deals_won_last_month"]) == (11_000, 2)
    assert (result["due_today"], result["overdue"], result["late"]) == (1, 1, 1)
    assert len(result["attention"]["coming_up"]) == 1

    months = [month["month"] for month in result["months"]]
    assert len(set(months)) == 12
    assert months == sorted(months)
    assert months[-2:] == [f"{end_of_last_month:%Y-%m}", f"{today:%Y-%m}"]
    assert datetime.strptime(months[0], "%Y-%m").month == today.month % 12 + 1
    assert result["months"][-3]["revenue_cents"] == 100_000
