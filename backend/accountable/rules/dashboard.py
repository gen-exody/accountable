"""Every figure and list on the dashboard, worked out from the records each time."""

from datetime import date

from sqlalchemy import Connection

from accountable import clock
from accountable.choices import OPEN_STAGES, WON
from accountable.db import queries
from accountable.db.tables import contacts, organizations
from accountable.rules import activities, deals

MONTHS_SHOWN = 12
RECENT_ENTRIES = 10


def _value(some_deals: list[dict]) -> int:
    return sum(deal["value_cents"] for deal in some_deals)


def _expected(some_deals: list[dict]) -> int:
    """Added up exactly. A part of a cent is dropped only at the end, as on the pipeline board (B10)."""
    return sum(deal["value_cents"] * deal["probability"] for deal in some_deals) // 100


def _last_months(today: date) -> list[str]:
    """The last 12 months, such as `2026-12`, ending with this one."""
    this_month = today.year * 12 + today.month - 1
    months = range(this_month - MONTHS_SHOWN + 1, this_month + 1)
    return [f"{month // 12:04}-{month % 12 + 1:02}" for month in months]


def _months(won: list[dict], today: date) -> list[dict]:
    """A won deal counts in the month of its close date (B4, B5, B9)."""
    months: dict[str, dict] = {
        month: {"month": month, "revenue_cents": 0, "deals_won": 0} for month in _last_months(today)
    }
    for deal in won:
        month = months.get(f"{deal['close_date']:%Y-%m}")
        if month:
            month["revenue_cents"] += deal["value_cents"]
            month["deals_won"] += 1
    return list(months.values())


def _funnel(all_deals: list[dict]) -> list[dict]:
    """The value that reached each stage. A deal reached its last open stage and every one before it, and a won deal
    reached them all (B6)."""
    steps = [*OPEN_STAGES, WON]

    def furthest(deal: dict) -> int:
        return steps.index(WON if deal["stage"] == WON else deal["last_open_stage"])

    return [
        {"stage": stage, "value_cents": _value([deal for deal in all_deals if furthest(deal) >= step])}
        for step, stage in enumerate(steps)
    ]


def _open_by_stage(open_deals: list[dict]) -> list[dict]:
    by_stage = {stage: [deal for deal in open_deals if deal["stage"] == stage] for stage in OPEN_STAGES}
    return [
        {
            "stage": stage,
            "deal_count": len(in_stage),
            "value_cents": _value(in_stage),
            "expected_revenue_cents": _expected(in_stage),
        }
        for stage, in_stage in by_stage.items()
    ]


def _attention(follow_ups: list[dict], late_deals: list[dict], today: date) -> dict:
    items: list[dict] = [
        {"kind": "follow_up", "date": entry["follow_up_date"], "activity": entry} for entry in follow_ups
    ]
    late: list[dict] = [{"kind": "late_deal", "date": deal["expected_close_date"], "deal": deal} for deal in late_deals]
    return {
        "overdue": sorted([item for item in items if item["date"] < today] + late, key=lambda item: item["date"]),
        "today": [item for item in items if item["date"] == today],
        "coming_up": [item for item in items if item["date"] > today],
    }


def build(db: Connection) -> dict:
    today = clock.today()
    all_deals = deals.list_all(db)
    open_deals = [deal for deal in all_deals if deals.is_open(deal["stage"])]
    late_deals = sorted((deal for deal in open_deals if deal["is_late"]), key=lambda deal: deal["id"])
    months = _months([deal for deal in all_deals if deal["stage"] == WON], today)
    last_month, this_month = months[-2:]
    follow_ups = [activities.activity_entry(row) for row in queries.open_follow_ups(db)]
    attention = _attention(follow_ups, late_deals, today)

    return {
        "is_empty": not all_deals and not queries.count(db, contacts) and not queries.count(db, organizations),
        "due_today": len(attention["today"]),
        "overdue": len(attention["overdue"]) - len(late_deals),
        "late": len(late_deals),
        "attention": attention,
        "figures": {
            "revenue_this_month_cents": this_month["revenue_cents"],
            "revenue_last_month_cents": last_month["revenue_cents"],
            "deals_won_this_month": this_month["deals_won"],
            "deals_won_last_month": last_month["deals_won"],
            "open_pipeline_cents": _value(open_deals),
            "open_deal_count": len(open_deals),
            "expected_revenue_cents": _expected(open_deals),
        },
        "months": months,
        "funnel": _funnel(all_deals),
        "open_by_stage": _open_by_stage(open_deals),
        "recent": activities.recent(db, RECENT_ENTRIES),
    }
