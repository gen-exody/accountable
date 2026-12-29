"""The date and time. Nothing else in the backend asks the computer for them, so tests can set them."""

from datetime import UTC, date, datetime


def today() -> date:
    """The date on the computer running Accountable."""
    return date.today()


def now() -> datetime:
    return datetime.now(UTC)
