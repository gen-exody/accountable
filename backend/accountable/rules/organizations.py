"""Add, edit and delete an organization."""

import re
from urllib.parse import urlsplit

from sqlalchemy import Connection

from accountable.db import queries
from accountable.db.tables import organizations
from accountable.errors import NotFound, RuleBroken
from accountable.rules import contacts, deals

WEBSITE_LIMIT = 200


def tidy_website(typed: str | None) -> str | None:
    """Adds `https://` when there's no scheme, and accepts only web addresses (O2)."""
    if typed is None:
        return None
    # `javascript:` and `mailto:` have a scheme, but in `harborfoods.com:8080` the colon is before a port
    has_scheme = re.match(r"[a-z][a-z0-9+.-]*:(//|(?!\d))", typed, re.IGNORECASE)
    website = typed if has_scheme else f"https://{typed}"
    try:
        parts = urlsplit(website)
        _ = parts.port  # Raises when the port isn't a number
    except ValueError:
        parts = urlsplit("")
    host = parts.hostname or ""
    if (
        parts.scheme not in ("http", "https")
        or not re.fullmatch(r"[^\s.]+(\.[^\s.]+)+", host)
        or re.search(r"\s", website)
    ):
        raise RuleBroken("Enter a web address, such as harborfoods.com.", "website")
    if len(website) > WEBSITE_LIMIT:
        raise RuleBroken(f"Keep this to {WEBSITE_LIMIT} characters or fewer.", "website")
    return website


def list_all(db: Connection) -> list[dict]:
    return [dict(row) for row in queries.organization_list(db)]


def _find(db: Connection, organization_id: int) -> dict:
    row = queries.organization(db, organization_id)
    if row is None:
        raise NotFound("organization")
    return dict(row)


def get(db: Connection, organization_id: int) -> dict:
    return {
        **_find(db, organization_id),
        "contacts": contacts.list_all(db, organization_id=organization_id),
        "deals": deals.list_all(db, organization_id=organization_id),
    }


def _tidy(values: dict) -> dict:
    return {**values, "website": tidy_website(values["website"])} if "website" in values else values


def add(db: Connection, values: dict) -> dict:
    return _find(db, queries.add(db, organizations, _tidy(values)))


def edit(db: Connection, organization_id: int, changes: dict) -> dict:
    _find(db, organization_id)
    queries.change(db, organizations, organization_id, _tidy(changes))
    return _find(db, organization_id)


def delete(db: Connection, organization_id: int) -> None:
    """Its contacts and deals stay, with no organization (X1)."""
    _find(db, organization_id)
    queries.unlink_organization(db, organization_id)
    queries.remove(db, organizations, organization_id)
