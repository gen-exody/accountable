"""Timelines (T3) and follow-ups (T1, T4, T5)."""

from datetime import timedelta

import pytest

from accountable import clock
from accountable.errors import NotFound, RuleBroken
from accountable.rules import activities, contacts, deals
from conftest import days


def ago(**time):
    return clock.now() - timedelta(**time)


def described(entries: list[dict]) -> list[str]:
    return [entry.get("description") or f"{entry['from_stage']} to {entry['to_stage']}" for entry in entries]


class TestTimelines:
    def test_the_newest_entry_is_first(self, db, make):
        deal = make.deal()
        make.activity("Yesterday", deal_id=deal["id"], happened_at=ago(days=1))
        make.activity("Last week", deal_id=deal["id"], happened_at=ago(days=7))
        make.activity("An hour ago", deal_id=deal["id"], happened_at=ago(hours=1))
        deals.move(db, deal["id"], "Qualified", None)
        assert described(deals.get(db, deal["id"])["timeline"]) == [
            "New to Qualified",
            "An hour ago",
            "Yesterday",
            "Last week",
        ]

    def test_entries_from_the_same_moment_are_in_the_order_they_were_added(self, db, make):
        contact = make.contact()
        for name in ("First", "Second", "Third"):
            make.activity(name, contact_id=contact["id"])
        assert described(contacts.get(db, contact["id"])["timeline"]) == ["Third", "Second", "First"]

    def test_a_contacts_timeline_includes_their_deals(self, db, make):
        contact, other = make.contact(), make.contact("Luis Ortega")
        deal = make.deal(main_contact_id=contact["id"])
        unrelated = make.deal("Barn sensors", main_contact_id=other["id"])
        make.activity("On the contact", contact_id=contact["id"], happened_at=ago(days=2))
        make.activity("On the deal", deal_id=deal["id"], happened_at=ago(days=1))
        make.activity("On another deal", deal_id=unrelated["id"])
        make.activity("On another contact", contact_id=other["id"])
        deals.move(db, deal["id"], "Won", None)

        timeline = contacts.get(db, contact["id"])["timeline"]
        assert described(timeline) == ["New to Won", "On the deal", "On the contact"]
        link = {"id": deal["id"], "name": "Dock cameras"}
        assert [entry["deal"] for entry in timeline] == [link, link, None]
        assert timeline[2]["contact"] == {"id": contact["id"], "name": "Maya Chen"}

    def test_it_follows_the_main_contact_there_is_now(self, db, make):
        first, second = make.contact(), make.contact("Luis Ortega")
        deal = make.deal(main_contact_id=first["id"])
        make.activity("On the deal", deal_id=deal["id"])
        deals.move(db, deal["id"], "Qualified", None)
        deals.edit(db, deal["id"], {"main_contact_id": second["id"]})
        assert contacts.get(db, first["id"])["timeline"] == []
        assert len(contacts.get(db, second["id"])["timeline"]) == 2

    def test_a_contact_without_deals_sees_only_their_own(self, db, make):
        contact = make.contact()
        make.activity("On a deal with no main contact", deal_id=make.deal()["id"])
        make.activity("On the contact", contact_id=contact["id"])
        assert described(contacts.get(db, contact["id"])["timeline"]) == ["On the contact"]

    def test_a_deals_timeline_has_only_its_own(self, db, make):
        contact = make.contact()
        deal = make.deal(main_contact_id=contact["id"])
        make.activity("On the contact", contact_id=contact["id"])
        make.activity("On another deal", deal_id=make.deal("Barn sensors")["id"])
        make.activity("On the deal", deal_id=deal["id"])
        assert described(deals.get(db, deal["id"])["timeline"]) == ["On the deal"]


class TestFollowUps:
    def test_an_activity_starts_as_a_note_without_one(self, make):
        activity = make.activity(contact_id=make.contact()["id"])
        assert (activity["type"], activity["follow_up_date"], activity["done"]) == ("Note", None, False)

    def test_done_and_not_done(self, db, make):
        activity = make.activity(contact_id=make.contact()["id"], follow_up_date=days(-1))
        assert (activity["done"], activity["is_overdue"]) == (False, True)
        done = activities.edit(db, activity["id"], {"done": True})
        assert (done["done"], done["is_overdue"], done["follow_up_date"]) == (True, False, days(-1))
        back = activities.edit(db, activity["id"], {"done": False})
        assert (back["done"], back["is_overdue"]) == (False, True)

    @pytest.mark.parametrize(("day", "overdue"), [(-1, True), (0, False), (1, False)])
    def test_overdue_is_before_today(self, make, day, overdue):
        activity = make.activity(contact_id=make.contact()["id"], follow_up_date=days(day))
        assert activity["is_overdue"] is overdue

    def test_editing(self, db, make):
        activity = make.activity(contact_id=make.contact()["id"], follow_up_date=days(1))
        changes = {
            "type": "Call",
            "description": "Left a message",
            "happened_at": ago(days=3),
            "follow_up_date": days(5),
        }
        edited = activities.edit(db, activity["id"], changes)
        assert {key: edited[key] for key in ("type", "description", "follow_up_date")} == {
            "type": "Call",
            "description": "Left a message",
            "follow_up_date": days(5),
        }
        assert edited["at"] == ago(days=3)

    def test_removing_the_date_removes_done_too(self, db, make):
        activity = make.activity(contact_id=make.contact()["id"], follow_up_date=days(1), done=True)
        assert activity["done"]
        edited = activities.edit(db, activity["id"], {"follow_up_date": None})
        assert (edited["follow_up_date"], edited["done"]) == (None, False)

    def test_only_a_follow_up_can_be_done(self, db, make):
        contact = make.contact()
        assert not make.activity(contact_id=contact["id"], done=True)["done"]
        activity = make.activity(contact_id=contact["id"])
        assert not activities.edit(db, activity["id"], {"done": True})["done"]

    def test_a_time_in_the_future_is_refused(self, db, make):
        contact = make.contact()
        activity = make.activity(contact_id=contact["id"])
        late = clock.now() + timedelta(minutes=5, seconds=1)
        with pytest.raises(RuleBroken) as error:
            make.activity(contact_id=contact["id"], happened_at=late)
        assert error.value.field == "happened_at"
        with pytest.raises(RuleBroken):
            activities.edit(db, activity["id"], {"happened_at": late})
        # Five minutes are allowed, because two clocks can differ
        make.activity(contact_id=contact["id"], happened_at=clock.now() + timedelta(minutes=5))

    def test_it_needs_a_contact_or_a_deal_and_not_both(self, make):
        contact, deal = make.contact(), make.deal()
        with pytest.raises(RuleBroken):
            make.activity()
        with pytest.raises(RuleBroken):
            make.activity(contact_id=contact["id"], deal_id=deal["id"])

    def test_missing_records(self, db, make):
        with pytest.raises(NotFound):
            activities.edit(db, 999, {"done": True})
        for link in ("contact_id", "deal_id"):
            with pytest.raises(RuleBroken) as error:
                make.activity(**{link: 999})
            assert error.value.field == link
