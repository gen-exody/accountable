"""Every address in the spec's API table. Each one checks the fields, calls a rule and returns the result."""

from typing import Annotated

from fastapi import APIRouter, Depends, Path
from sqlalchemy import Connection

from accountable import schemas
from accountable.choices import STAGES
from accountable.db.connection import transaction
from accountable.rules import activities, contacts, dashboard, deals, organizations

router = APIRouter()

# The transaction ends before the response is sent, so whatever the browser loads next includes the change. One at a time,
# because two that both read and then write could block each other.
Db = Annotated[Connection, Depends(transaction, scope="function", max_concurrency=1)]
Id = Annotated[int, Path(ge=1, le=schemas.LARGEST_ID)]


@router.get("/dashboard", response_model=schemas.Dashboard)
def get_dashboard(db: Db):
    return dashboard.build(db)


@router.get("/stages", response_model=list[schemas.Stage])
def list_stages():
    return STAGES


# Organizations


@router.get("/organizations", response_model=list[schemas.Organization])
def list_organizations(db: Db):
    return organizations.list_all(db)


@router.post("/organizations", response_model=schemas.Organization, status_code=201)
def add_organization(db: Db, new: schemas.NewOrganization):
    return organizations.add(db, new.sent())


@router.get("/organizations/{record_id}", response_model=schemas.OrganizationDetail)
def get_organization(db: Db, record_id: Id):
    return organizations.get(db, record_id)


@router.patch("/organizations/{record_id}", response_model=schemas.Organization)
def edit_organization(db: Db, record_id: Id, changes: schemas.OrganizationEdit):
    return organizations.edit(db, record_id, changes.sent())


@router.delete("/organizations/{record_id}", status_code=204)
def delete_organization(db: Db, record_id: Id) -> None:
    organizations.delete(db, record_id)


# Contacts


@router.get("/contacts", response_model=list[schemas.Contact])
def list_contacts(db: Db):
    return contacts.list_all(db)


@router.post("/contacts", response_model=schemas.Contact, status_code=201)
def add_contact(db: Db, new: schemas.NewContact):
    return contacts.add(db, new.sent())


@router.get("/contacts/{record_id}", response_model=schemas.ContactDetail)
def get_contact(db: Db, record_id: Id):
    return contacts.get(db, record_id)


@router.patch("/contacts/{record_id}", response_model=schemas.Contact)
def edit_contact(db: Db, record_id: Id, changes: schemas.ContactEdit):
    return contacts.edit(db, record_id, changes.sent())


@router.delete("/contacts/{record_id}", status_code=204)
def delete_contact(db: Db, record_id: Id) -> None:
    contacts.delete(db, record_id)


# Deals


@router.get("/deals", response_model=list[schemas.Deal])
def list_deals(db: Db):
    return deals.list_all(db)


@router.post("/deals", response_model=schemas.Deal, status_code=201)
def add_deal(db: Db, new: schemas.NewDeal):
    return deals.add(db, new.sent())


@router.get("/deals/{record_id}", response_model=schemas.DealDetail)
def get_deal(db: Db, record_id: Id):
    return deals.get(db, record_id)


@router.patch("/deals/{record_id}", response_model=schemas.Deal)
def edit_deal(db: Db, record_id: Id, changes: schemas.DealEdit):
    return deals.edit(db, record_id, changes.sent())


@router.delete("/deals/{record_id}", status_code=204)
def delete_deal(db: Db, record_id: Id) -> None:
    deals.delete(db, record_id)


@router.post("/deals/{record_id}/move", response_model=schemas.Deal)
def move_deal(db: Db, record_id: Id, move: schemas.Move):
    return deals.move(db, record_id, move.stage, move.before_deal_id)


# Activities


@router.post("/activities", response_model=schemas.ActivityEntry, status_code=201)
def add_activity(db: Db, new: schemas.NewActivity):
    return activities.add(db, new.sent())


@router.patch("/activities/{record_id}", response_model=schemas.ActivityEntry)
def edit_activity(db: Db, record_id: Id, changes: schemas.ActivityEdit):
    return activities.edit(db, record_id, changes.sent())


@router.delete("/activities/{record_id}", status_code=204)
def delete_activity(db: Db, record_id: Id) -> None:
    activities.delete(db, record_id)
