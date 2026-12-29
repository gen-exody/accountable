"""The fixed lists. Every layer uses this file, and it uses none of them."""

from dataclasses import dataclass


@dataclass(frozen=True)
class Stage:
    name: str
    probability: int
    is_open: bool


STAGES = (
    Stage("New", 10, True),
    Stage("Qualified", 25, True),
    Stage("Proposal", 50, True),
    Stage("Negotiation", 75, True),
    Stage("Won", 100, False),
    Stage("Lost", 0, False),
)

STAGE_NAMES = tuple(stage.name for stage in STAGES)
OPEN_STAGES = tuple(stage.name for stage in STAGES if stage.is_open)
USUAL_PROBABILITY = {stage.name: stage.probability for stage in STAGES}
FIRST_STAGE = STAGE_NAMES[0]
WON = "Won"
LOST = "Lost"

CONTACT_STATUSES = ("Lead", "Qualified", "Customer")
FIRST_STATUS = "Lead"
CUSTOMER = "Customer"

ACTIVITY_TYPES = ("Note", "Call", "Email")
