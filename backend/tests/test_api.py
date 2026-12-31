"""Every address answers with the agreed shape, and every error has one shape."""

import pytest
from fastapi.testclient import TestClient

from accountable.db import queries
from accountable.main import app
from conftest import ADDRESS

ORGANIZATION = {"id", "name", "website", "industry", "notes", "contact_count", "open_deal_count"}
CONTACT = {"id", "name", "email", "phone", "job_title", "status", "organization_id", "organization_name"}
DEAL = {
    "id",
    "name",
    "organization_id",
    "organization_name",
    "main_contact_id",
    "main_contact_name",
    "stage",
    "value_cents",
    "probability",
    "close_date",
    "expected_close_date",
    "is_late",
    "position",
}
ENTRY = {"kind", "id", "at", "contact", "deal"}
ACTIVITY = ENTRY | {"type", "description", "follow_up_date", "done", "is_overdue"}
STAGE_CHANGE = ENTRY | {"from_stage", "to_stage"}


@pytest.fixture
def client():
    """The app after its first start, with the sample data."""
    with TestClient(app, ADDRESS, raise_server_exceptions=False) as client:
        yield client


def ok(response, status=200):
    assert response.status_code == status, response.text
    return response.json()


def check_entries(entries: list[dict]) -> None:
    assert {entry["kind"] for entry in entries} == {"activity", "stage_change"}
    for entry in entries:
        assert set(entry) == (ACTIVITY if entry["kind"] == "activity" else STAGE_CHANGE)
        assert entry["at"].endswith("Z")
        links = [link for link in (entry["contact"], entry["deal"]) if link]
        assert len(links) == 1 and set(links[0]) == {"id", "name"}
    assert [entry["at"] for entry in entries] == sorted((entry["at"] for entry in entries), reverse=True)


def test_stages_are_in_pipeline_order(client):
    assert ok(client.get("/api/stages")) == [
        {"name": "New", "probability": 10, "is_open": True},
        {"name": "Qualified", "probability": 25, "is_open": True},
        {"name": "Proposal", "probability": 50, "is_open": True},
        {"name": "Negotiation", "probability": 75, "is_open": True},
        {"name": "Won", "probability": 100, "is_open": False},
        {"name": "Lost", "probability": 0, "is_open": False},
    ]


@pytest.mark.parametrize(
    ("address", "count", "fields", "detail"),
    [
        ("organizations", 15, ORGANIZATION, {"contacts", "deals"}),
        ("contacts", 40, CONTACT, {"deals", "timeline", "activity_count"}),
        ("deals", 45, DEAL, {"timeline", "activity_count"}),
    ],
)
def test_lists_and_records(client, address, count, fields, detail):
    records = ok(client.get(f"/api/{address}"))
    assert len(records) == count
    assert all(set(record) == fields for record in records)
    one = ok(client.get(f"/api/{address}/{records[0]['id']}"))
    assert set(one) == fields | detail
    assert {key: one[key] for key in fields} == records[0]


def test_an_organizations_records_match_its_counts(client):
    for organization in ok(client.get("/api/organizations")):
        one = ok(client.get(f"/api/organizations/{organization['id']}"))
        assert all(set(contact) == CONTACT for contact in one["contacts"])
        assert all(set(deal) == DEAL for deal in one["deals"])
        assert len(one["contacts"]) == organization["contact_count"]
        is_open = [deal for deal in one["deals"] if deal["stage"] not in ("Won", "Lost")]
        assert len(is_open) == organization["open_deal_count"]


def test_timelines(client):
    contact = next(contact for contact in ok(client.get("/api/contacts")) if contact["name"] == "Maya Chen")
    check_entries(ok(client.get(f"/api/contacts/{contact['id']}"))["timeline"])
    deal = next(deal for deal in ok(client.get("/api/deals")) if deal["name"] == "Dock cameras")
    check_entries(ok(client.get(f"/api/deals/{deal['id']}"))["timeline"])


def test_dashboard(client):
    dashboard = ok(client.get("/api/dashboard"))
    assert set(dashboard) == {
        "is_empty",
        "due_today",
        "overdue",
        "late",
        "attention",
        "figures",
        "months",
        "funnel",
        "open_by_stage",
        "recent",
    }
    assert set(dashboard["attention"]) == {"overdue", "today", "coming_up"}
    assert len(dashboard["figures"]) == 7
    assert [len(dashboard[part]) for part in ("months", "funnel", "open_by_stage", "recent")] == [12, 5, 4, 10]
    check_entries(dashboard["recent"])
    assert {item["kind"] for item in dashboard["attention"]["overdue"]} == {"follow_up", "late_deal"}
    for item in dashboard["attention"]["overdue"]:
        assert set(item["activity"]) == ACTIVITY if item["kind"] == "follow_up" else set(item["deal"]) == DEAL
    # B10: the same figures as the ones the pipeline works out from the list
    is_open = [deal for deal in ok(client.get("/api/deals")) if deal["stage"] not in ("Won", "Lost")]
    figures = dashboard["figures"]
    assert figures["open_pipeline_cents"] == sum(deal["value_cents"] for deal in is_open)
    assert (
        figures["expected_revenue_cents"] == sum(deal["value_cents"] * deal["probability"] for deal in is_open) // 100
    )


def test_add_edit_and_delete(client):
    new = {
        "organizations": ({"name": "Harbor Foods"}, {"industry": "Retail"}, ORGANIZATION),
        "contacts": ({"name": "Maya Chen"}, {"status": "Customer"}, CONTACT),
        "deals": ({"name": "Dock cameras", "value_cents": 5, "close_date": "2027-01-06"}, {"stage": "Won"}, DEAL),
        "activities": (
            {"description": "Called", "happened_at": "2026-12-01T09:00:00Z", "deal_id": 1},
            {"type": "Call"},
            ACTIVITY,
        ),
    }
    for address, (values, changes, fields) in new.items():
        record = ok(client.post(f"/api/{address}", json=values), 201)
        assert set(record) == fields
        edited = ok(client.patch(f"/api/{address}/{record['id']}", json=changes))
        assert set(edited) == fields
        assert changes.items() <= edited.items()
        deleted = client.delete(f"/api/{address}/{record['id']}")
        assert (deleted.status_code, deleted.content) == (204, b"")
        assert client.delete(f"/api/{address}/{record['id']}").status_code == 404


def test_a_change_is_saved_before_the_answer(client):
    for number in range(20):
        ok(client.patch("/api/contacts/1", json={"phone": str(number)}))
        assert ok(client.get("/api/contacts/1"))["phone"] == str(number)


def test_move(client):
    cards = [deal for deal in ok(client.get("/api/deals")) if deal["stage"] == "Proposal"]
    moved = ok(client.post("/api/deals/1/move", json={"stage": "Proposal", "before_deal_id": cards[1]["id"]}))
    assert set(moved) == DEAL
    assert (moved["stage"], moved["position"], moved["probability"]) == ("Proposal", 1, 50)
    assert ok(client.post("/api/deals/1/move", json={"stage": "Lost"}))["position"] == 5


def test_a_refused_move_has_a_message_and_no_field(client):
    body = ok(client.post("/api/deals/1/move", json={"stage": "Won", "before_deal_id": 2}), 422)
    assert body["fields"] == {}
    assert body["message"].startswith("The board has changed")


@pytest.mark.parametrize(
    ("address", "kind"), [("organizations", "organization"), ("contacts", "contact"), ("deals", "deal")]
)
def test_a_missing_record(client, address, kind):
    for response in (
        client.get(f"/api/{address}/999"),
        client.patch(f"/api/{address}/999", json={"name": "New name"}),
        client.delete(f"/api/{address}/999"),
    ):
        assert ok(response, 404) == {"message": f"We couldn't find that {kind}.", "fields": {}}
    for wrong in ("abc", "0", "-1", str(2**70)):
        assert ok(client.get(f"/api/{address}/{wrong}"), 404)["fields"] == {}


def test_a_broken_rule_names_the_field(client):
    body = ok(client.patch("/api/deals/1", json={"probability": 101}), 422)
    message = "Enter a whole number from 0 to 100."
    assert body == {"message": message, "fields": {"probability": message}}


@pytest.mark.parametrize(
    ("host", "status"),
    [
        ("localhost:5173", 200),
        ("127.0.0.1:8000", 200),
        ("attacker.example", 400),
        ("attacker.example:8000", 400),
        ("localhost.attacker.example", 400),
        ("", 400),
    ],
)
def test_only_this_computers_own_names_are_answered(client, host, status):
    """A website whose name was pointed at this computer (DNS rebinding) can't read or change anything."""
    assert client.get("/api/contacts", headers={"Host": host}).status_code == status
    assert client.delete("/api/contacts/1", headers={"Host": host}).status_code == (204 if status == 200 else status)


def test_other_errors_have_the_same_shape(client, monkeypatch):
    for response, status in [
        (client.get("/api/nothing"), 404),
        (client.put("/api/deals"), 405),
        (client.post("/api/deals", content="not json", headers={"Content-Type": "application/json"}), 422),
        (client.post("/api/deals", json=[1]), 422),
    ]:
        assert set(ok(response, status)) == {"message", "fields"}

    def fail(*_, **__):
        raise RuntimeError("The disk is full")

    monkeypatch.setattr(queries, "change", fail)
    body = ok(client.patch("/api/contacts/1", json={"name": "New name"}), 500)
    assert body == {"message": "Something went wrong, and nothing was saved. Try again.", "fields": {}}
