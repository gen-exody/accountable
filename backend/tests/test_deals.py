"""The deal rules: D2 to D9, the places on the board and the history."""

from datetime import timedelta

import pytest

from accountable import clock
from accountable.errors import NotFound, RuleBroken
from accountable.rules import deals
from conftest import days

USUAL = {"New": 10, "Qualified": 25, "Proposal": 50, "Negotiation": 75, "Won": 100, "Lost": 0}


@pytest.fixture(params=["move", "edit"])
def to_stage(request, db):
    """Changes a deal's stage on the pipeline and in the form. Every test that uses it covers D9."""

    def change(deal: dict, stage: str) -> dict:
        if request.param == "move":
            return deals.move(db, deal["id"], stage, None)
        return deals.edit(db, deal["id"], {"stage": stage})

    return change


class TestStages:
    @pytest.mark.parametrize("stage", ["Qualified", "Proposal", "Negotiation", "Won", "Lost"])
    def test_a_new_stage_sets_its_usual_probability(self, make, to_stage, stage):
        deal = make.deal(probability=33)
        assert deal["probability"] == 33
        assert to_stage(deal, stage)["probability"] == USUAL[stage]

    def test_a_probability_set_by_hand_stays_until_the_stage_changes(self, db, make):
        deal = make.deal(stage="Proposal")
        assert deals.edit(db, deal["id"], {"probability": 60})["probability"] == 60
        make.deal("Another", stage="Proposal")
        assert deals.move(db, deal["id"], "Proposal", None)["probability"] == 60
        assert deals.edit(db, deal["id"], {"name": "New name", "stage": "Proposal"})["probability"] == 60
        assert deals.move(db, deal["id"], "Negotiation", None)["probability"] == 75

    def test_a_probability_sent_with_a_new_stage_is_kept(self, db, make):
        deal = make.deal()
        changed = deals.edit(db, deal["id"], {"stage": "Negotiation", "probability": 90})
        assert changed["probability"] == 90

    @pytest.mark.parametrize(("stage", "probability"), [("Won", 100), ("Lost", 0)])
    def test_won_is_100_and_lost_0_whatever_is_sent(self, db, make, stage, probability):
        assert make.deal(stage=stage, close_date=days(0), probability=42)["probability"] == probability
        deal = make.deal()
        assert deals.edit(db, deal["id"], {"stage": stage, "probability": 42})["probability"] == probability
        assert deals.edit(db, deal["id"], {"probability": 42})["probability"] == probability

    @pytest.mark.parametrize("stage", ["Won", "Lost"])
    def test_closing_sets_today_as_the_close_date(self, make, to_stage, stage):
        changed = to_stage(make.deal(close_date=days(30)), stage)
        assert changed["close_date"] == days(0)
        assert changed["expected_close_date"] == days(30)

    @pytest.mark.parametrize(("first", "second"), [("Won", "Lost"), ("Lost", "Won")])
    def test_going_from_one_to_the_other_sets_today_again(self, make, to_stage, first, second):
        deal = make.deal(stage=first, close_date=days(-20))
        assert to_stage(deal, second)["close_date"] == days(0)

    def test_the_close_date_sent_with_won_is_kept(self, db, make):
        deal = make.deal()
        changed = deals.edit(db, deal["id"], {"stage": "Won", "close_date": days(-3)})
        assert (changed["close_date"], changed["expected_close_date"]) == (days(-3), days(30))

    def test_reopening_brings_back_the_expected_date(self, make, to_stage):
        reopened = to_stage(to_stage(make.deal(close_date=days(30)), "Won"), "Proposal")
        assert reopened["close_date"] == reopened["expected_close_date"] == days(30)
        assert reopened["closed_date"] is None
        assert not reopened["is_late"]

    def test_a_reopened_deal_is_late_at_once_when_that_date_has_passed(self, make, to_stage):
        won = to_stage(make.deal(close_date=days(-1)), "Won")
        assert not won["is_late"]
        assert to_stage(won, "Negotiation")["is_late"]

    def test_a_deal_added_as_won_has_the_same_date_when_it_reopens(self, make, to_stage):
        won = make.deal(stage="Won", close_date=days(-5))
        reopened = to_stage(won, "New")
        assert (reopened["close_date"], reopened["is_late"]) == (days(-5), True)

    def test_a_win_makes_the_main_contact_a_customer(self, make, to_stage, status_of):
        contact, other = make.contact(), make.contact("Luis Ortega")
        deal = make.deal(main_contact_id=contact["id"])
        assert status_of(contact) == "Lead"
        to_stage(deal, "Won")
        assert (status_of(contact), status_of(other)) == ("Customer", "Lead")

    def test_losing_doesnt(self, make, to_stage, status_of):
        contact = make.contact()
        to_stage(make.deal(main_contact_id=contact["id"]), "Lost")
        assert status_of(contact) == "Lead"

    def test_a_deal_added_as_won_makes_its_contact_a_customer(self, make, status_of):
        contact = make.contact()
        make.deal(stage="Won", close_date=days(0), main_contact_id=contact["id"])
        assert status_of(contact) == "Customer"

    def test_a_different_main_contact_on_a_won_deal_becomes_a_customer(self, db, make, status_of):
        first, second = make.contact(), make.contact("Luis Ortega")
        deal = make.deal(stage="Won", close_date=days(0), main_contact_id=first["id"])
        deals.edit(db, deal["id"], {"main_contact_id": second["id"]})
        assert status_of(second) == "Customer"

    def test_winning_with_a_new_main_contact_changes_only_the_new_one(self, db, make, status_of):
        first, second = make.contact(), make.contact("Luis Ortega")
        deal = make.deal(main_contact_id=first["id"])
        deals.edit(db, deal["id"], {"stage": "Won", "main_contact_id": second["id"]})
        assert (status_of(first), status_of(second)) == ("Lead", "Customer")

    def test_editing_a_won_deal_leaves_a_status_changed_by_hand(self, db, make, status_of):
        from accountable.rules import contacts

        contact = make.contact()
        deal = make.deal(stage="Won", close_date=days(0), main_contact_id=contact["id"])
        contacts.edit(db, contact["id"], {"status": "Qualified"})
        deals.edit(db, deal["id"], {"name": "New name", "main_contact_id": contact["id"]})
        assert status_of(contact) == "Qualified"

    def test_reopening_doesnt_undo_it(self, make, to_stage, status_of):
        contact = make.contact()
        deal = make.deal(main_contact_id=contact["id"])
        to_stage(to_stage(deal, "Won"), "Proposal")
        assert status_of(contact) == "Customer"


def test_a_move_and_an_edit_give_the_same_deal(db, make):
    """D9: every change from one stage to another."""
    for start in USUAL:
        for stage in USUAL:
            if start == stage:
                continue
            close_date = days(-9)
            moved, edited = (make.deal(stage=start, close_date=close_date, probability=33) for _ in range(2))
            moved = deals.move(db, moved["id"], stage, None)
            edited = deals.edit(db, edited["id"], {"stage": stage})
            own = {"id", "position", "created_at"}
            assert {k: v for k, v in moved.items() if k not in own} == {k: v for k, v in edited.items() if k not in own}


class TestDates:
    @pytest.mark.parametrize("stage", ["Won", "Lost"])
    def test_a_closed_deals_date_cant_be_after_today(self, db, make, stage):
        deal = make.deal(stage=stage, close_date=days(0))
        with pytest.raises(RuleBroken) as error:
            deals.edit(db, deal["id"], {"close_date": days(1)})
        assert error.value.field == "close_date"
        with pytest.raises(RuleBroken):
            make.deal(stage=stage, close_date=days(1))
        with pytest.raises(RuleBroken):
            deals.edit(db, make.deal()["id"], {"stage": stage, "close_date": days(1)})

    def test_the_date_can_be_edited_at_any_time(self, db, make):
        deal = make.deal()
        assert deals.edit(db, deal["id"], {"close_date": days(90)})["close_date"] == days(90)
        won = deals.move(db, deal["id"], "Won", None)
        edited = deals.edit(db, won["id"], {"close_date": days(-40)})
        assert (edited["close_date"], edited["expected_close_date"]) == (days(-40), days(90))

    @pytest.mark.parametrize(("day", "late"), [(-1, True), (0, False), (1, False)])
    def test_late_is_before_today(self, make, day, late):
        assert make.deal(close_date=days(day))["is_late"] is late

    def test_a_closed_deal_is_never_late(self, make, to_stage):
        deal = make.deal(close_date=days(-10))
        assert not to_stage(deal, "Won")["is_late"]
        assert not to_stage(deal, "Lost")["is_late"]


class TestPlaces:
    @pytest.fixture
    def cards(self, make):
        """Three cards in New and three in Proposal, from top to bottom."""
        return {
            name: make.deal(name, stage=stage)["id"]
            for stage, names in {"New": "cba", "Proposal": "zyx"}.items()
            for name in names
        }

    @pytest.mark.parametrize(("before", "expected"), [("x", "axyz"), ("y", "xayz"), ("z", "xyaz"), (None, "xyza")])
    def test_in_another_column(self, db, cards, column, before, expected):
        deals.move(db, cards["a"], "Proposal", cards.get(before))
        assert column("Proposal") == list(expected)
        assert column("New") == ["b", "c"]

    @pytest.mark.parametrize(
        ("card", "before", "expected"),
        [
            ("c", "a", "cab"),
            ("c", "b", "acb"),
            ("a", "c", "bac"),
            ("a", None, "bca"),
            ("b", None, "acb"),
            ("b", "a", "bac"),
            ("a", "b", "abc"),
            ("c", None, "abc"),
            ("b", "c", "abc"),
        ],
    )
    def test_in_its_own_column(self, db, cards, column, card, before, expected):
        deals.move(db, cards[card], "New", cards.get(before))
        assert column("New") == list(expected)
        assert column("Proposal") == ["x", "y", "z"]

    def test_in_an_empty_column(self, db, cards, column):
        deals.move(db, cards["b"], "Won", None)
        assert column("Won") == ["b"]
        assert column("New") == ["a", "c"]

    def test_new_deals_go_to_the_top(self, make, cards, column):
        make.deal("d", stage="Proposal")
        assert column("Proposal") == ["d", "x", "y", "z"]

    def test_a_stage_changed_in_the_form_goes_to_the_top(self, db, cards, column):
        deals.edit(db, cards["b"], {"stage": "Proposal"})
        assert column("Proposal") == ["b", "x", "y", "z"]
        assert column("New") == ["a", "c"]

    def test_an_edit_without_a_new_stage_leaves_the_place(self, db, cards, column):
        deals.edit(db, cards["b"], {"name": "B", "stage": "New"})
        assert column("New") == ["a", "B", "c"]

    def test_no_gaps_after_a_delete(self, db, cards, column):
        deals.delete(db, cards["a"])
        deals.delete(db, cards["y"])
        assert column("New") == ["b", "c"]
        assert column("Proposal") == ["x", "z"]

    def test_a_card_cant_go_above_one_that_isnt_in_the_column(self, db, cards, column):
        for before in (cards["b"], 999):
            with pytest.raises(RuleBroken) as error:
                deals.move(db, cards["a"], "Proposal", before)
            assert error.value.field is None
        with pytest.raises(RuleBroken):
            deals.move(db, cards["a"], "New", cards["a"])
        assert column("New") == ["a", "b", "c"]

    def test_a_deal_that_doesnt_exist(self, db, cards):
        with pytest.raises(NotFound):
            deals.move(db, 999, "Won", None)


class TestHistory:
    def test_each_stage_change_adds_one_entry(self, make, to_stage, history_of):
        deal = make.deal()
        for stage in ("Qualified", "Won", "Lost", "New"):
            to_stage(deal, stage)
        assert history_of(deal) == [("New", "Qualified"), ("Qualified", "Won"), ("Won", "Lost"), ("Lost", "New")]

    def test_adding_a_deal_and_moving_within_a_column_add_none(self, db, make, history_of):
        deal, _ = make.deal(stage="Proposal"), make.deal("Another", stage="Proposal")
        deals.move(db, deal["id"], "Proposal", None)
        deals.move(db, deal["id"], "Proposal", None)
        deals.edit(db, deal["id"], {"stage": "Proposal", "name": "New name"})
        assert history_of(deal) == []

    def test_it_has_the_time(self, db, make):
        deal = make.deal()
        deals.move(db, deal["id"], "Won", None)
        [entry] = deals.get(db, deal["id"])["timeline"]
        assert abs(entry["at"] - clock.now()) < timedelta(seconds=1)
        assert (entry["kind"], entry["from_stage"], entry["to_stage"]) == ("stage_change", "New", "Won")
