"""Every rule in the spec's Fields table, at the limit and just past it, through the API."""

from datetime import timedelta

import pytest
from fastapi.testclient import TestClient

from accountable import clock
from accountable.db import setup
from accountable.main import app
from conftest import ADDRESS, days

DEAL = {"name": "Dock cameras", "value_cents": 100, "close_date": "2027-01-06"}


@pytest.fixture
def client():
    setup.clear()
    with TestClient(app, ADDRESS) as client:
        yield client


@pytest.fixture
def now():
    return clock.now().isoformat()


def refused(response, field: str) -> str:
    """Checks that only this field was refused, and returns the message."""
    assert response.status_code == 422, response.text
    body = response.json()
    assert list(body["fields"]) == [field]
    assert body["message"] == body["fields"][field]
    return body["message"]


@pytest.mark.parametrize(("address", "others"), [("organizations", {}), ("contacts", {}), ("deals", DEAL)])
class TestNames:
    def test_required(self, client, address, others):
        missing = {key: value for key, value in others.items() if key != "name"}
        assert refused(client.post(f"/api/{address}", json=missing), "name") == "Enter a name."
        for name in ("", "   ", None):
            assert refused(client.post(f"/api/{address}", json={**others, "name": name}), "name") == "Enter a name."

    def test_up_to_200_characters(self, client, address, others):
        assert client.post(f"/api/{address}", json={**others, "name": "a" * 200}).status_code == 201
        message = refused(client.post(f"/api/{address}", json={**others, "name": "a" * 201}), "name")
        assert message == "Keep this to 200 characters or fewer."

    def test_spaces_are_removed_before_counting(self, client, address, others):
        response = client.post(f"/api/{address}", json={**others, "name": "  " + "a" * 200 + " \n"})
        assert response.json()["name"] == "a" * 200

    def test_cant_be_emptied(self, client, address, others):
        record = client.post(f"/api/{address}", json={**others, "name": "First"}).json()
        for name in ("", None):
            refused(client.patch(f"/api/{address}/{record['id']}", json={"name": name}), "name")
        assert client.get(f"/api/{address}/{record['id']}").json()["name"] == "First"

    def test_two_can_be_the_same(self, client, address, others):
        assert [client.post(f"/api/{address}", json={**others, "name": "Same"}).status_code for _ in "ab"] == [201, 201]


@pytest.mark.parametrize(
    ("address", "field", "limit"),
    [
        ("organizations", "industry", 200),
        ("organizations", "notes", 5_000),
        ("contacts", "phone", 200),
        ("contacts", "job_title", 200),
    ],
)
def test_optional_text(client, address, field, limit):
    add = lambda value: client.post(f"/api/{address}", json={"name": "Name", field: value})
    assert add("x" * limit).json()[field] == "x" * limit
    assert refused(add("x" * (limit + 1)), field) == f"Keep this to {limit:,} characters or fewer."
    assert add("  text  ").json()[field] == "text"
    assert add("   ").json()[field] is None
    record = add("text").json()
    assert client.patch(f"/api/{address}/{record['id']}", json={field: None}).json()[field] is None
    refused(add(5), field)


class TestWebsites:
    @pytest.mark.parametrize(
        ("typed", "saved"),
        [
            ("harborfoods.com", "https://harborfoods.com"),
            ("  www.harborfoods.com/about ", "https://www.harborfoods.com/about"),
            ("http://harborfoods.com", "http://harborfoods.com"),
            ("HTTPS://harborfoods.com", "HTTPS://harborfoods.com"),
            ("harborfoods.com:8080/shop", "https://harborfoods.com:8080/shop"),
            ("", None),
            (None, None),
        ],
    )
    def test_accepted(self, client, typed, saved):
        response = client.post("/api/organizations", json={"name": "Harbor Foods", "website": typed})
        assert response.json()["website"] == saved

    @pytest.mark.parametrize(
        "typed",
        [
            "javascript:alert(1)",
            "JavaScript:alert(1)",
            "javascript://harborfoods.com/%0aalert(1)",
            "javascript:1",
            "mailto:maya@example.com",
            "ftp://harborfoods.com",
            "data:text/html,hello",
            "file:///etc/passwd",
            "harbor foods",
            "harborfoods",
            "https://",
            "https://harbor foods.com",
            "harborfoods.com:shop",
            "https://.com",
        ],
    )
    def test_refused(self, client, typed):
        response = client.post("/api/organizations", json={"name": "Harbor Foods", "website": typed})
        assert refused(response, "website") == "Enter a web address, such as harborfoods.com."

    def test_up_to_200_characters_with_the_scheme(self, client):
        def add(length):
            typed = "harborfoods.com/".ljust(length - len("https://"), "a")
            return client.post("/api/organizations", json={"name": "Harbor Foods", "website": typed})

        assert len(add(200).json()["website"]) == 200
        assert refused(add(201), "website") == "Keep this to 200 characters or fewer."


class TestContacts:
    @pytest.mark.parametrize("email", ["maya@example.com", " maya.chen+crm@mail.example.co.uk "])
    def test_email(self, client, email):
        assert client.post("/api/contacts", json={"name": "Maya", "email": email}).json()["email"] == email.strip()

    @pytest.mark.parametrize(
        "email", ["maya", "maya@", "@example.com", "maya@example", "a b@example.com", "a@b@c.com", "a@.com"]
    )
    def test_not_an_email(self, client, email):
        response = client.post("/api/contacts", json={"name": "Maya", "email": email})
        assert refused(response, "email") == "Enter an email address, such as name@example.com."

    def test_status(self, client):
        contact = client.post("/api/contacts", json={"name": "Maya"}).json()
        assert contact["status"] == "Lead"
        for status in ("Qualified", "Customer", "Lead"):
            edited = client.patch(f"/api/contacts/{contact['id']}", json={"status": status})
            assert edited.json()["status"] == status
        for status in ("lead", "Other", None, 1):
            refused(client.patch(f"/api/contacts/{contact['id']}", json={"status": status}), "status")

    def test_organization(self, client):
        organization = client.post("/api/organizations", json={"name": "Harbor Foods"}).json()
        contact = client.post("/api/contacts", json={"name": "Maya", "organization_id": organization["id"]}).json()
        assert contact["organization_name"] == "Harbor Foods"
        for missing in (999, 0, "1", 2**70):
            refused(
                client.patch(f"/api/contacts/{contact['id']}", json={"organization_id": missing}), "organization_id"
            )
        emptied = client.patch(f"/api/contacts/{contact['id']}", json={"organization_id": None}).json()
        assert (emptied["organization_id"], emptied["organization_name"]) == (None, None)


class TestDeals:
    def add(self, client, **values):
        return client.post("/api/deals", json={**DEAL, **values})

    def test_only_three_fields_are_needed(self, client):
        deal = self.add(client).json()
        assert (deal["stage"], deal["probability"], deal["organization_id"], deal["main_contact_id"]) == (
            "New",
            10,
            None,
            None,
        )

    @pytest.mark.parametrize(("stage", "probability"), [("Proposal", 50), ("Won", 100), ("Lost", 0)])
    def test_the_probability_starts_at_the_stages_usual_one(self, client, stage, probability):
        assert self.add(client, stage=stage, close_date="2026-12-01").json()["probability"] == probability

    def test_value(self, client):
        for value in (0, 1, 100_000_000_000):
            assert self.add(client, value_cents=value).json()["value_cents"] == value
        for value in (-1, 10.5, "100", None, True):
            assert refused(self.add(client, value_cents=value), "value_cents") == "Enter a value of $0 or more."
        message = refused(self.add(client, value_cents=100_000_000_001), "value_cents")
        assert message == "Enter a value of $1,000,000,000 or less."

    def test_probability(self, client):
        for probability in (0, 100):
            assert self.add(client, probability=probability).json()["probability"] == probability
        for probability in (-1, 101, 50.5, "50", None):
            message = refused(self.add(client, probability=probability), "probability")
            assert message == "Enter a whole number from 0 to 100."

    def test_close_date(self, client):
        for close_date in ("2027-02-30", "tomorrow", "", None, 5):
            assert refused(self.add(client, close_date=close_date), "close_date") == "Enter a close date."
        assert self.add(client, stage="Won", close_date=str(days(0))).status_code == 201
        message = refused(self.add(client, stage="Won", close_date=str(days(1))), "close_date")
        assert message == "A closed deal's close date can't be later than today."

    def test_stage(self, client):
        for stage in ("won", "Closed", None):
            refused(self.add(client, stage=stage), "stage")

    def test_the_contact_can_belong_to_a_different_organization(self, client):
        first, second = (client.post("/api/organizations", json={"name": name}).json()["id"] for name in "ab")
        contact = client.post("/api/contacts", json={"name": "Maya", "organization_id": first}).json()["id"]
        deal = self.add(client, organization_id=second, main_contact_id=contact).json()
        assert (deal["organization_name"], deal["main_contact_name"]) == ("b", "Maya")
        refused(self.add(client, main_contact_id=999), "main_contact_id")
        refused(self.add(client, organization_id=999), "organization_id")

    @pytest.mark.parametrize("field", ["is_late", "expected_close_date", "position", "id"])
    def test_a_field_that_can_only_be_read_is_refused(self, client, field):
        deal = self.add(client).json()
        refused(client.patch(f"/api/deals/{deal['id']}", json={field: deal[field]}), field)

    def test_every_problem_is_named(self, client):
        response = client.post("/api/deals", json={"name": "", "value_cents": -1})
        assert response.json()["fields"] == {
            "name": "Enter a name.",
            "value_cents": "Enter a value of $0 or more.",
            "close_date": "Enter a close date.",
        }


class TestActivities:
    @pytest.fixture
    def add(self, client, now):
        contact = client.post("/api/contacts", json={"name": "Maya"}).json()["id"]
        values = {"contact_id": contact, "description": "Called", "happened_at": now}
        return lambda **changes: client.post("/api/activities", json={**values, **changes})

    def test_type(self, add):
        assert add().json()["type"] == "Note"
        assert [add(type=kind).status_code for kind in ("Note", "Call", "Email")] == [201] * 3
        refused(add(type="Meeting"), "type")

    def test_description(self, add):
        assert len(add(description=" " + "x" * 5_000).json()["description"]) == 5_000
        assert refused(add(description="x" * 5_001), "description") == "Keep this to 5,000 characters or fewer."
        assert refused(add(description="  "), "description") == "Enter a description."

    def test_when_it_happened(self, add):
        in_five_minutes = clock.now() + timedelta(minutes=5)
        assert add(happened_at=in_five_minutes.isoformat()).status_code == 201
        later = (in_five_minutes + timedelta(seconds=1)).isoformat()
        assert "can't be in the future" in refused(add(happened_at=later), "happened_at")
        for time in ("2026-12-28T09:40", "yesterday", "", None):
            refused(add(happened_at=time), "happened_at")

    def test_the_time_is_saved_in_utc(self, add):
        assert add(happened_at="2026-12-01T09:40:00-08:00").json()["at"] == "2026-12-01T17:40:00Z"

    def test_follow_up_date(self, add):
        assert add(follow_up_date="2027-01-04").json()["follow_up_date"] == "2027-01-04"
        assert add(follow_up_date=None).json()["follow_up_date"] is None
        refused(add(follow_up_date="soon"), "follow_up_date")
        refused(add(done="maybe"), "done")


def test_an_edit_changes_only_the_fields_it_was_sent(client):
    organization = {
        "name": "Harbor Foods",
        "website": "https://harborfoods.com",
        "industry": "Food",
        "notes": "Two warehouses",
    }
    record = client.post("/api/organizations", json=organization).json()
    edited = client.patch(f"/api/organizations/{record['id']}", json={"industry": "Retail"}).json()
    assert edited == {**record, "industry": "Retail"}

    deal = client.post("/api/deals", json={**DEAL, "probability": 40, "organization_id": record["id"]}).json()
    edited = client.patch(f"/api/deals/{deal['id']}", json={"value_cents": 5}).json()
    assert edited == {**deal, "value_cents": 5}
    assert client.patch(f"/api/deals/{deal['id']}", json={}).json() == edited


def test_the_last_of_two_edits_wins(client):
    """A9: two tabs opened the same contact."""
    contact = client.post("/api/contacts", json={"name": "Maya", "phone": "1"}).json()["id"]
    client.patch(f"/api/contacts/{contact}", json={"phone": "2", "job_title": "Director"})
    client.patch(f"/api/contacts/{contact}", json={"phone": "3"})
    saved = client.get(f"/api/contacts/{contact}").json()
    assert (saved["phone"], saved["job_title"]) == ("3", "Director")
