"""The fields each request accepts, with the spec's limits in words the user can read, and the shape of each response."""

from datetime import date, datetime
from typing import Annotated, Any, Literal

from pydantic import AfterValidator, BaseModel, BeforeValidator, ConfigDict, Field
from pydantic_core import PydanticCustomError

from accountable.choices import ACTIVITY_TYPES, CONTACT_STATUSES, STAGE_NAMES

SHORT_TEXT = 200
LONG_TEXT = 5_000
HIGHEST_VALUE_CENTS = 100_000_000_000
LARGEST_ID = 2**63 - 1


def _problem(message: str) -> PydanticCustomError:
    return PydanticCustomError("accountable", "{message}", {"message": message})


def _text(limit: int, missing: str | None = None):
    """Text without the spaces around it. `missing` is what to say when a required one is empty."""

    def check(value: Any) -> str | None:
        if value is not None and not isinstance(value, str):
            raise _problem("Enter some text.")
        text = (value or "").strip()
        if not text:
            if missing:
                raise _problem(missing)
            return None
        if len(text) > limit:
            raise _problem(f"Keep this to {limit:,} characters or fewer.")
        return text

    return BeforeValidator(check)


def _whole_number(lowest: int, highest: int, wrong: str, too_high: str | None = None):
    def check(value: Any) -> int:
        if not isinstance(value, int) or isinstance(value, bool) or value < lowest:
            raise _problem(wrong)
        if value > highest:
            raise _problem(too_high or wrong)
        return value

    return BeforeValidator(check)


def _choice(options: tuple[str, ...], message: str):
    def check(value: Any) -> str:
        if value not in options:
            raise _problem(message)
        return value

    return BeforeValidator(check)


def _calendar_date(missing: str):
    def check(value: Any) -> date:
        try:
            return date.fromisoformat(value)
        except (TypeError, ValueError):
            raise _problem(missing) from None

    return BeforeValidator(check)


def _moment(value: Any) -> datetime:
    try:
        moment = datetime.fromisoformat(value)
        if moment.tzinfo is not None:
            return moment
    except (TypeError, ValueError):
        pass
    raise _problem("Enter the date and time it happened.")


def _email(value: str | None) -> str | None:
    if value is not None:
        name, at, domain = value.partition("@")
        parts = domain.split(".")
        if not name or not at or "@" in domain or len(parts) < 2 or not all(parts) or any(c.isspace() for c in value):
            raise _problem("Enter an email address, such as name@example.com.")
    return value


Name = Annotated[str, _text(SHORT_TEXT, missing="Enter a name.")]
ShortText = Annotated[str | None, _text(SHORT_TEXT)]
LongText = Annotated[str | None, _text(LONG_TEXT)]
Email = Annotated[str | None, AfterValidator(_email), _text(SHORT_TEXT)]
Description = Annotated[str, _text(LONG_TEXT, missing="Enter a description.")]
StageName = Annotated[str, _choice(STAGE_NAMES, "Pick a stage from the list.")]
Status = Annotated[str, _choice(CONTACT_STATUSES, "Pick a status from the list.")]
ActivityType = Annotated[str, _choice(ACTIVITY_TYPES, "Pick a type from the list.")]
Value = Annotated[
    int,
    _whole_number(0, HIGHEST_VALUE_CENTS, "Enter a value of $0 or more.", "Enter a value of $1,000,000,000 or less."),
]
Probability = Annotated[int, _whole_number(0, 100, "Enter a whole number from 0 to 100.")]
CloseDate = Annotated[date, _calendar_date("Enter a close date.")]
FollowUpDate = Annotated[date, _calendar_date("Enter a date, or leave this empty.")] | None
Moment = Annotated[datetime, BeforeValidator(_moment)]
LinkedId = Annotated[int, _whole_number(1, LARGEST_ID, "Pick one from the list.")] | None


class Request(BaseModel):
    # A field that can only be read, such as is_late, is refused rather than ignored
    model_config = ConfigDict(extra="forbid")

    def sent(self) -> dict[str, Any]:
        """Only the fields that were in the request, so an edit changes nothing else."""
        return self.model_dump(exclude_unset=True)


# In an edit every field is optional, but a required one can't be emptied: its type doesn't accept null.
UNCHANGED: Any = None


class OrganizationEdit(Request):
    name: Name = UNCHANGED
    # Whether it's a web address, and its limit, are checked in the rules, where `https://` is added
    website: Annotated[str | None, _text(LONG_TEXT)] = None
    industry: ShortText = None
    notes: LongText = None


class NewOrganization(OrganizationEdit):
    name: Name


class ContactEdit(Request):
    name: Name = UNCHANGED
    email: Email = None
    phone: ShortText = None
    job_title: ShortText = None
    status: Status = UNCHANGED
    organization_id: LinkedId = None


class NewContact(ContactEdit):
    name: Name


class DealEdit(Request):
    name: Name = UNCHANGED
    value_cents: Value = UNCHANGED
    close_date: CloseDate = UNCHANGED
    stage: StageName = UNCHANGED
    probability: Probability = UNCHANGED
    organization_id: LinkedId = None
    main_contact_id: LinkedId = None


class NewDeal(DealEdit):
    name: Name
    value_cents: Value
    close_date: CloseDate


class Move(Request):
    stage: StageName
    before_deal_id: LinkedId = None


class ActivityEdit(Request):
    type: ActivityType = UNCHANGED
    description: Description = UNCHANGED
    happened_at: Moment = UNCHANGED
    follow_up_date: FollowUpDate = None
    done: bool = UNCHANGED


class NewActivity(ActivityEdit):
    description: Description
    happened_at: Moment
    contact_id: LinkedId = None
    deal_id: LinkedId = None


# What to say when a required field isn't in the request at all
MISSING = {
    "name": "Enter a name.",
    "value_cents": "Enter a value of $0 or more.",
    "close_date": "Enter a close date.",
    "description": "Enter a description.",
    "happened_at": "Enter the date and time it happened.",
    "stage": "Pick a stage from the list.",
}


# Responses


class Stage(BaseModel):
    name: str
    probability: int
    is_open: bool


class Organization(BaseModel):
    id: int
    name: str
    website: str | None
    industry: str | None
    notes: str | None
    contact_count: int
    open_deal_count: int


class Contact(BaseModel):
    id: int
    name: str
    email: str | None
    phone: str | None
    job_title: str | None
    status: str
    organization_id: int | None
    organization_name: str | None


class Deal(BaseModel):
    id: int
    name: str
    organization_id: int | None
    organization_name: str | None
    main_contact_id: int | None
    main_contact_name: str | None
    stage: str
    value_cents: int
    probability: int
    close_date: date
    expected_close_date: date
    is_late: bool
    position: int


class Link(BaseModel):
    id: int
    name: str


class ActivityEntry(BaseModel):
    kind: Literal["activity"]
    id: int
    at: datetime
    contact: Link | None
    deal: Link | None
    type: str
    description: str
    follow_up_date: date | None
    done: bool
    is_overdue: bool


class StageChangeEntry(BaseModel):
    kind: Literal["stage_change"]
    id: int
    at: datetime
    contact: Link | None
    deal: Link | None
    from_stage: str
    to_stage: str


TimelineEntry = Annotated[ActivityEntry | StageChangeEntry, Field(discriminator="kind")]


class OrganizationDetail(Organization):
    contacts: list[Contact]
    deals: list[Deal]


class ContactDetail(Contact):
    deals: list[Deal]
    timeline: list[TimelineEntry]
    activity_count: int


class DealDetail(Deal):
    timeline: list[TimelineEntry]
    activity_count: int


class FollowUpItem(BaseModel):
    kind: Literal["follow_up"]
    date: date
    activity: ActivityEntry


class LateDealItem(BaseModel):
    kind: Literal["late_deal"]
    date: date
    deal: Deal


AttentionItem = Annotated[FollowUpItem | LateDealItem, Field(discriminator="kind")]


class Attention(BaseModel):
    overdue: list[AttentionItem]
    today: list[AttentionItem]
    coming_up: list[AttentionItem]


class Figures(BaseModel):
    revenue_this_month_cents: int
    revenue_last_month_cents: int
    deals_won_this_month: int
    deals_won_last_month: int
    open_pipeline_cents: int
    open_deal_count: int
    expected_revenue_cents: int


class Month(BaseModel):
    month: str
    revenue_cents: int
    deals_won: int


class FunnelStep(BaseModel):
    stage: str
    value_cents: int


class OpenStage(BaseModel):
    stage: str
    deal_count: int
    value_cents: int
    expected_revenue_cents: int


class Dashboard(BaseModel):
    is_empty: bool
    due_today: int
    overdue: int
    late: int
    attention: Attention
    figures: Figures
    months: list[Month]
    funnel: list[FunnelStep]
    open_by_stage: list[OpenStage]
    recent: list[TimelineEntry]
