"""The sample data, worked out from a given date. The companies and people are invented."""

from calendar import monthrange
from datetime import date, datetime, time, timedelta

from accountable.choices import FIRST_STAGE, LOST, OPEN_STAGES, USUAL_PROBABILITY, WON

# Name, industry, notes
ORGANIZATIONS = [
    (
        "Harbor Foods",
        "Food distribution",
        "Two warehouses and a cold store. Maya signs off anything under $50,000 herself.",
    ),
    (
        "Brightwater Hotels",
        "Hospitality",
        "Six hotels on the coast. Each property has its own budget, agreed in March.",
    ),
    ("Kestrel Robotics", "Manufacturing", "Growing fast. A second production line opens next year."),
    ("Juniper Freight", "Logistics", "120 drivers and three depots. Prefers short trials before a full rollout."),
    ("Pinecrest Homes", "Construction", "Needs temporary networks on building sites, usually at short notice."),
    ("Northgate Dental", "Healthcare", "Three practices. Installation has to happen outside opening hours."),
    ("Meridian Legal", "Legal services", "Careful about security. Every contract goes through Grace."),
    ("Tidewater Marine", "Marine services", "Repair yard and marina. Equipment has to survive salt water."),
    ("Fieldstone Farms", "Agriculture", "Family business with 2,000 acres. Harvest is the wrong time to call."),
    ("Oakhurst Fitness", "Health and fitness", "Four clubs, with a fifth planned for the summer."),
    ("Copperline Electric", "Energy", "Regional installer with 60 engineers on the road."),
    ("Larkspur Schools", "Education", "Three campuses. The governors approve spending once a term."),
    ("Alder and Finch", "Design", "Architecture and interiors studio of 35 people."),
    ("Summit Outfitters", "Retail", "Nine outdoor stores. No changes to the tills in November and December."),
    ("Quarry Road Brewing", "Food and drink", None),
]

# Name, organization, job title, status
CONTACTS = [
    ("Maya Chen", "Harbor Foods", "Operations Director", "Customer"),
    ("Luis Ortega", "Harbor Foods", "Warehouse Manager", "Customer"),
    ("Hannah Price", "Harbor Foods", "Finance Manager", "Lead"),
    ("Olivia Grant", "Brightwater Hotels", "Head of IT", "Customer"),
    ("Yuki Tanaka", "Brightwater Hotels", "Property Manager", "Qualified"),
    ("Marcus Bell", "Brightwater Hotels", "Purchasing Manager", "Lead"),
    ("Anton Weiss", "Kestrel Robotics", "Head of Engineering", "Customer"),
    ("Leila Farouk", "Kestrel Robotics", "Plant Manager", "Qualified"),
    ("Noah Brandt", "Kestrel Robotics", "Buyer", "Lead"),
    ("Sam Okafor", "Juniper Freight", "Fleet Manager", "Customer"),
    ("Dana Whitlock", "Juniper Freight", "Driver Operations Lead", "Qualified"),
    ("Erin Doyle", "Juniper Freight", "Office Manager", "Lead"),
    ("Claire Dubois", "Pinecrest Homes", "Project Director", "Customer"),
    ("Tom Reyes", "Pinecrest Homes", "Site Manager", "Qualified"),
    ("Nadia Rahman", "Northgate Dental", "Practice Owner", "Customer"),
    ("Paul Jensen", "Northgate Dental", "Practice Manager", "Qualified"),
    ("Grace Holloway", "Meridian Legal", "Managing Partner", "Customer"),
    ("Sofia Klein", "Meridian Legal", "IT Coordinator", "Qualified"),
    ("Victor Lang", "Meridian Legal", "Office Manager", "Lead"),
    ("Greta Olsen", "Tidewater Marine", "Operations Manager", "Customer"),
    ("Ben Carver", "Tidewater Marine", "Yard Engineer", "Qualified"),
    ("Walt Hensley", "Fieldstone Farms", "Owner", "Customer"),
    ("June Hensley", "Fieldstone Farms", "Farm Manager", "Lead"),
    ("Andre Silva", "Oakhurst Fitness", "Club Director", "Customer"),
    ("Bea Lindqvist", "Oakhurst Fitness", "General Manager", "Lead"),
    ("Frank Delaney", "Copperline Electric", "Operations Director", "Customer"),
    ("Priya Nair", "Copperline Electric", "IT Manager", "Qualified"),
    ("Peter Lowell", "Larkspur Schools", "Head of Facilities", "Customer"),
    ("Rosa Delgado", "Larkspur Schools", "Business Manager", "Lead"),
    ("Amina Yusuf", "Larkspur Schools", "Deputy Head", "Lead"),
    ("Caleb Finch", "Alder and Finch", "Partner", "Customer"),
    ("Ines Moreau", "Alder and Finch", "Studio Director", "Qualified"),
    ("Kara Novak", "Summit Outfitters", "Retail Operations Manager", "Customer"),
    ("Jonas Meyer", "Summit Outfitters", "Store Systems Lead", "Qualified"),
    ("Tess Adler", "Summit Outfitters", "Stock Controller", "Lead"),
    ("Owen Maddox", "Quarry Road Brewing", "Owner", "Customer"),
    ("Lily Marsh", "Quarry Road Brewing", "Taproom Manager", "Lead"),
    ("Rachel Stone", None, "Independent Consultant", "Lead"),
    ("Diego Fuentes", None, "Property Developer", "Lead"),
    ("Helen Park", None, "Clinic Director", "Lead"),
]

# Stage, name, organization, main contact, value in dollars, days until it's expected to close, a probability set by hand
# if there is one, and how many days ago it moved to each stage after New. Late deals are the ones with a date in the past.
OPEN_DEALS = [
    ("New", "Wi-Fi for three campuses", "Larkspur Schools", "Rosa Delgado", 64_000, 102, None, []),
    ("New", "Phone system replacement", "Meridian Legal", "Sofia Klein", 18_500, 74, None, []),
    ("New", "Booking kiosks", "Oakhurst Fitness", "Bea Lindqvist", 12_400, 88, None, []),
    ("New", "Stockroom scanners", "Summit Outfitters", "Tess Adler", 9_800, 60, None, []),
    ("New", "Security cameras", "Quarry Road Brewing", "Lily Marsh", 7_250, 67, None, []),
    ("Qualified", "Site office setup", "Pinecrest Homes", "Tom Reyes", 21_300, -10, None, [33]),
    ("Qualified", "Guest Wi-Fi upgrade", "Brightwater Hotels", "Yuki Tanaka", 52_000, 81, None, [18]),
    ("Qualified", "Tablets for drivers", "Juniper Freight", "Dana Whitlock", 38_600, 53, None, [6]),
    ("Qualified", "Backup and recovery", "Northgate Dental", "Paul Jensen", 14_900, 39, None, [22]),
    ("Qualified", "Network check", "Tidewater Marine", "Ben Carver", 6_400, 32, None, [15]),
    ("Proposal", "Barn sensors", "Fieldstone Farms", "Walt Hensley", 27_750, -6, None, [48, 24]),
    ("Proposal", "Workshop network", "Kestrel Robotics", "Leila Farouk", 88_500, 46, 60, [41, 17]),
    ("Proposal", "Support contract renewal", "Harbor Foods", "Maya Chen", 46_000, 25, None, [36, 19]),
    ("Proposal", "Reception screens", "Northgate Dental", "Nadia Rahman", 8_900, 18, None, [29, 16]),
    ("Negotiation", "Dock cameras", "Tidewater Marine", "Greta Olsen", 19_600, 9, None, [44, 26, 0]),
    ("Negotiation", "Checkouts for nine stores", "Summit Outfitters", "Jonas Meyer", 72_400, -17, None, [75, 52, 27]),
    ("Negotiation", "Managed IT, two years", "Copperline Electric", "Priya Nair", 96_000, 11, None, [63, 40, 20]),
    ("Negotiation", "Design studio servers", "Alder and Finch", "Ines Moreau", 33_200, 23, 80, [51, 31, 15]),
]

# Name, organization, main contact, value in dollars, months ago and day of the month
WON_DEALS = [
    ("Robot cell cabling", "Kestrel Robotics", "Anton Weiss", 48_300, 0, 17),
    ("Driver phones", "Juniper Freight", "Sam Okafor", 26_900, 0, 10),
    ("Showroom network", "Pinecrest Homes", "Claire Dubois", 34_600, 0, 3),
    ("Support contract", "Northgate Dental", "Nadia Rahman", 28_800, 1, 19),
    ("Warehouse Wi-Fi", "Harbor Foods", "Luis Ortega", 39_700, 1, 5),
    ("Security review", "Meridian Legal", "Grace Holloway", 11_900, 2, 22),
    ("Front desk tablets", "Brightwater Hotels", "Olivia Grant", 44_600, 2, 8),
    ("Phone system", "Tidewater Marine", "Greta Olsen", 17_400, 3, 24),
    ("Weather stations", "Fieldstone Farms", "Walt Hensley", 22_900, 3, 10),
    ("Test bench network", "Kestrel Robotics", "Anton Weiss", 29_800, 4, 27),
    ("Email migration", "Brightwater Hotels", "Olivia Grant", 15_200, 4, 19),
    ("Cold store sensors", "Harbor Foods", "Maya Chen", 36_500, 4, 6),
    ("Door access", "Oakhurst Fitness", "Andre Silva", 27_600, 5, 9),
    ("Firewall upgrade", "Copperline Electric", "Frank Delaney", 12_300, 6, 25),
    ("Classroom screens", "Larkspur Schools", "Peter Lowell", 58_200, 6, 18),
    ("Backup and recovery", "Alder and Finch", "Caleb Finch", 13_700, 7, 29),
    ("Stock system", "Summit Outfitters", "Kara Novak", 42_000, 7, 8),
    ("Depot Wi-Fi", "Juniper Freight", "Sam Okafor", 31_400, 8, 16),
    ("Laptop refresh", "Pinecrest Homes", "Claire Dubois", 18_900, 9, 27),
    ("Practice network", "Northgate Dental", "Nadia Rahman", 24_500, 9, 11),
    ("Website hosting", "Quarry Road Brewing", "Owen Maddox", 9_600, 10, 20),
    ("Office move cabling", "Meridian Legal", "Grace Holloway", 16_800, 11, 14),
]

# Name, organization, main contact, value in dollars, days since it was lost, and the open stage it was in last
LOST_DEALS = [
    ("Cloud phone trial", "Oakhurst Fitness", "Andre Silva", 11_200, 14, "Qualified"),
    ("Van tracking", "Fieldstone Farms", "June Hensley", 19_500, 46, "Proposal"),
    ("Taproom tills", "Quarry Road Brewing", "Owen Maddox", 23_800, 74, "Negotiation"),
    ("Pupil lockers", "Larkspur Schools", "Amina Yusuf", 34_000, 116, "Proposal"),
    ("Rendering servers", "Alder and Finch", "Caleb Finch", 41_500, 159, "New"),
]

# The deal's name and organization, then the type, days ago, time, description, days until the follow-up if there is one,
# and whether that's done
OPEN_DEAL_ACTIVITIES = {
    ("Wi-Fi for three campuses", "Larkspur Schools"): [
        ("Email", 16, "11:20", "Sent an outline of the three campuses and what each one would need.", None, False),
        ("Call", 9, "14:05", "Rosa wants a price for each campus, so they could start with one.", -2, True),
    ],
    ("Phone system replacement", "Meridian Legal"): [
        ("Call", 13, "10:15", "Sofia says the old system drops calls about once a week.", None, False),
    ],
    ("Booking kiosks", "Oakhurst Fitness"): [
        ("Email", 20, "09:50", "Sent photos of the two kiosk models.", None, False),
    ],
    ("Stockroom scanners", "Summit Outfitters"): [
        (
            "Call",
            12,
            "15:30",
            "Tess counts stock by hand on Mondays. Four scanners would cover the busy stores.",
            None,
            False,
        ),
    ],
    ("Security cameras", "Quarry Road Brewing"): [
        ("Note", 17, "16:10", "Cameras are needed for the yard and the cellar door, not the taproom.", None, False),
    ],
    ("Site office setup", "Pinecrest Homes"): [
        (
            "Call",
            34,
            "08:45",
            "New site opens in spring. They need internet, phones and a printer in two cabins.",
            None,
            False,
        ),
        ("Email", 21, "13:15", "Tom is waiting for the site address before we can check the coverage.", None, False),
    ],
    ("Guest Wi-Fi upgrade", "Brightwater Hotels"): [
        (
            "Call",
            19,
            "11:00",
            "Guests complain about the signal on the top floor. Two hotels to start with.",
            None,
            False,
        ),
        ("Note", 11, "15:45", "Hotels are quiet in February, which is the best time to install.", None, False),
    ],
    ("Tablets for drivers", "Juniper Freight"): [
        ("Email", 15, "10:30", "Sent prices for 40 and for 120 tablets.", None, False),
        ("Call", 6, "14:20", "Dana is trying two tablets in the vans first.", 14, False),
    ],
    ("Backup and recovery", "Northgate Dental"): [
        (
            "Call",
            23,
            "12:10",
            "Their last backup was three weeks old. Paul wants this fixed before spring.",
            None,
            False,
        ),
    ],
    ("Network check", "Tidewater Marine"): [
        ("Email", 16, "09:25", "Ben sent the plan of the yard with the current cable runs.", None, False),
    ],
    ("Barn sensors", "Fieldstone Farms"): [
        ("Call", 25, "07:55", "Walt wants temperature and humidity in all four barns.", None, False),
        ("Email", 10, "16:40", "Sent the revised quote. Check that Walt has it.", -5, False),
    ],
    ("Workshop network", "Kestrel Robotics"): [
        (
            "Note",
            28,
            "13:35",
            "Visited the new line. The network cabinet has to be away from the welding bays.",
            None,
            False,
        ),
        ("Call", 12, "09:15", "Leila has the budget. She is comparing us with one other supplier.", None, False),
    ],
    ("Support contract renewal", "Harbor Foods"): [
        ("Email", 20, "10:05", "Sent the renewal with prices for one year and for two.", -13, True),
        ("Call", 5, "11:30", "Maya is choosing between one year and two. Call back for the answer.", 0, False),
    ],
    ("Reception screens", "Northgate Dental"): [
        ("Email", 17, "15:05", "Nadia picked the 43 inch screens for all three practices.", None, False),
        ("Note", 13, "10:50", "Screens are in stock until the middle of January.", 7, False),
    ],
    ("Dock cameras", "Tidewater Marine"): [
        ("Note", 27, "14:30", "Eight cameras cover the dock, with two more for the fuel berth.", None, False),
        ("Call", 0, "09:32", "Greta is booking the installers. Confirm the date.", 2, False),
    ],
    ("Checkouts for nine stores", "Summit Outfitters"): [
        ("Call", 54, "11:45", "Jonas showed me the old checkouts. Two of them restart on their own.", None, False),
        ("Email", 28, "09:40", "Agreed to install after the holidays, one store a week.", None, False),
    ],
    ("Managed IT, two years", "Copperline Electric"): [
        ("Email", 41, "14:50", "Sent the full proposal, with support from 7 AM to 7 PM.", None, False),
        ("Call", 12, "10:20", "Went through the contract. Priya wants the response times in writing.", -7, False),
    ],
    ("Design studio servers", "Alder and Finch"): [
        (
            "Note",
            32,
            "16:00",
            "The studio is on the second floor with no lift, so delivery needs two people.",
            None,
            False,
        ),
        ("Call", 14, "13:25", "Ines asked for one server fewer. Send new prices.", 10, False),
    ],
}

# The deal's name and organization, then the type, days before it closed, time, description, days after that the follow-up
# was due if there was one. All of these are done.
CLOSED_DEAL_ACTIVITIES = {
    ("Robot cell cabling", "Kestrel Robotics"): [
        ("Call", 5, "10:40", "Anton agreed the final price. The order is on its way.", 3),
        ("Note", 13, "15:20", "Measured the robot cell. 340 meters of cable, plus spares.", None),
    ],
    ("Driver phones", "Juniper Freight"): [
        ("Email", 6, "09:10", "Sent the contract for 60 phones to Sam.", 4),
    ],
    ("Showroom network", "Pinecrest Homes"): [
        ("Call", 4, "14:15", "Claire wants the showroom ready before the open weekend.", None),
    ],
    ("Support contract", "Northgate Dental"): [
        ("Email", 8, "11:55", "Nadia asked for a visit every quarter. Added it to the contract.", 5),
    ],
    ("Warehouse Wi-Fi", "Harbor Foods"): [
        ("Note", 15, "08:30", "Walked both warehouses with Luis. The tall racks block the signal at the back.", None),
        ("Call", 3, "13:45", "Luis is happy with the test. They want it live before the holidays.", None),
    ],
    ("Security review", "Meridian Legal"): [
        ("Call", 7, "16:25", "Grace needs the report before the partners meet.", 5),
    ],
    ("Front desk tablets", "Brightwater Hotels"): [
        ("Email", 9, "10:10", "Olivia approved the design for the check-in screen.", None),
    ],
    ("Phone system", "Tidewater Marine"): [
        ("Call", 6, "09:35", "Greta wants a loud bell in the workshop as well as the phones.", None),
    ],
    ("Weather stations", "Fieldstone Farms"): [
        ("Note", 11, "07:40", "Picked three spots for the stations, all in range of the farmhouse.", None),
    ],
    ("Test bench network", "Kestrel Robotics"): [
        ("Email", 5, "14:35", "Sent the test results to Anton. Everything passed.", None),
    ],
    ("Email migration", "Brightwater Hotels"): [
        ("Call", 8, "11:15", "Agreed to move the mailboxes over a weekend.", 6),
    ],
    ("Cold store sensors", "Harbor Foods"): [
        ("Note", 14, "13:05", "The sensors work down to minus 30, which is enough for the freezer.", None),
    ],
    ("Door access", "Oakhurst Fitness"): [
        ("Call", 7, "17:10", "Andre wants members to use the same card at every club.", None),
    ],
    ("Firewall upgrade", "Copperline Electric"): [
        ("Email", 4, "10:55", "Frank confirmed the date. The engineers will be offline for an hour.", None),
    ],
    ("Classroom screens", "Larkspur Schools"): [
        ("Note", 16, "15:50", "Installation has to wait for the summer break.", None),
        ("Call", 6, "12:20", "Peter has the governors' approval for all 24 classrooms.", None),
    ],
    ("Backup and recovery", "Alder and Finch"): [
        ("Email", 5, "09:05", "Caleb asked for a test restore first. Done, and it worked.", None),
    ],
    ("Stock system", "Summit Outfitters"): [
        ("Call", 9, "14:00", "Kara wants all nine stores on the same system by summer.", 7),
    ],
    ("Depot Wi-Fi", "Juniper Freight"): [
        ("Note", 12, "08:20", "The depot in the north needs two access points outside.", None),
    ],
    ("Laptop refresh", "Pinecrest Homes"): [
        ("Email", 3, "16:15", "Claire chose the lighter laptops for the site teams.", None),
    ],
    ("Practice network", "Northgate Dental"): [
        ("Call", 7, "18:05", "Work has to happen after 6 PM, when the last patient has left.", None),
    ],
    ("Website hosting", "Quarry Road Brewing"): [
        ("Email", 4, "12:40", "Owen sent the login for the old host.", None),
    ],
    ("Office move cabling", "Meridian Legal"): [
        ("Note", 10, "11:35", "New office has 42 desks and two meeting rooms.", None),
    ],
    ("Cloud phone trial", "Oakhurst Fitness"): [
        ("Call", 1, "15:15", "Andre is staying with the current phones for another year.", None),
    ],
    ("Van tracking", "Fieldstone Farms"): [
        ("Email", 2, "10:25", "June says five vans aren't enough to make tracking worth it.", None),
    ],
    ("Taproom tills", "Quarry Road Brewing"): [
        ("Call", 1, "13:30", "Owen went with the brewery's own supplier, who was cheaper.", None),
    ],
    ("Pupil lockers", "Larkspur Schools"): [
        ("Email", 3, "09:20", "Amina says the governors moved the money to the roof repair.", None),
    ],
    ("Rendering servers", "Alder and Finch"): [
        ("Call", 2, "14:55", "Caleb decided to rent servers by the hour instead.", None),
    ],
}

# The contact, then the type, days ago, time, description, days until the follow-up if there is one, and whether it's done
CONTACT_ACTIVITIES = {
    "Bea Lindqvist": [
        ("Note", 11, "12:30", "Bea asked to see a kiosk working before deciding.", -4, False),
    ],
    "Yuki Tanaka": [
        ("Email", 4, "10:00", "Sent questions about the floor plan. Call if there's no reply.", 0, False),
    ],
    "Rosa Delgado": [
        ("Email", 15, "15:55", "Rosa will have the budget after the governors meet.", 8, False),
    ],
    "Maya Chen": [
        ("Note", 38, "09:00", "Maya prefers a call to an email, before 10 in the morning.", None, False),
    ],
    "Hannah Price": [
        ("Email", 30, "11:10", "Introduced myself. Hannah looks after the budget from January.", None, False),
    ],
    "Marcus Bell": [
        ("Call", 26, "16:20", "Marcus buys for all six hotels. He wants one invoice for each hotel.", None, False),
    ],
    "Noah Brandt": [
        ("Email", 35, "13:50", "Sent our supplier form to Noah so we can be on their list.", -21, True),
    ],
    "Erin Doyle": [
        ("Call", 43, "10:45", "Erin is looking at new printers for the depots, but not before summer.", None, False),
    ],
    "Victor Lang": [
        ("Note", 56, "14:40", "Met Victor at the office move. He runs the building.", None, False),
    ],
    "June Hensley": [
        ("Call", 22, "08:05", "June may want sensors in the greenhouses if the barns go well.", None, False),
    ],
    "Amina Yusuf": [
        ("Email", 58, "12:00", "Amina asked for examples from other schools. Sent two.", None, False),
    ],
    "Rachel Stone": [
        ("Call", 24, "15:00", "Rachel advises small clinics on IT and may have two clients for us.", None, False),
        ("Email", 18, "09:45", "Sent Rachel our price list for clinics.", None, False),
    ],
    "Diego Fuentes": [
        ("Note", 31, "17:00", "Met Diego at a trade show. He is building 40 apartments.", None, False),
    ],
    "Helen Park": [
        ("Call", 13, "11:40", "Helen opens a new clinic next autumn and wants to talk in the spring.", None, False),
    ],
}

WORKING_DAY_START = time(9)


def _month_back(today: date, months: int, day: int) -> date:
    """A day in an earlier month, or in this one but never after today."""
    index = today.year * 12 + today.month - 1 - months
    year, month = index // 12, index % 12 + 1
    in_month = date(year, month, min(day, monthrange(year, month)[1]))
    return min(in_month, today)


def build(today: date, now: datetime) -> dict[str, list[dict]]:
    """The rows for each table. It's the same every time, apart from the dates."""

    def at(day: date, clock_time: time) -> datetime:
        """The time on an earlier day. Today's entries are in the last two hours instead, so none are in the future."""
        if day < today:
            return datetime.combine(day, clock_time).astimezone()
        midnight = datetime.combine(today, time()).astimezone()
        part_of_day = (clock_time.hour * 60 + clock_time.minute) / (24 * 60)
        return now - min(now - midnight, timedelta(hours=2)) * (1 - part_of_day)

    long_ago = at(today - timedelta(days=430), WORKING_DAY_START)
    rows: dict[str, list[dict]] = {
        "organizations": [],
        "contacts": [],
        "deals": [],
        "activities": [],
        "stage_changes": [],
    }

    def add(table: str, created_at: datetime, **values) -> int:
        row_id = len(rows[table]) + 1
        rows[table].append({"id": row_id, "created_at": created_at, **values})
        return row_id

    def add_activity(happened_at: datetime, kind: str, description: str, follow_up_date: date | None, done: bool, **on):
        add(
            "activities",
            happened_at,
            type=kind,
            contact_id=on.get("contact_id"),
            deal_id=on.get("deal_id"),
            description=description,
            happened_at=happened_at,
            follow_up_date=follow_up_date,
            done=done,
        )

    organization_ids = {None: None}
    for name, industry, notes in ORGANIZATIONS:
        website = f"https://{name.lower().replace(' ', '')}.example.com"
        organization_ids[name] = add(
            "organizations", long_ago, name=name, website=website, industry=industry, notes=notes
        )

    contact_ids = {}
    for index, (name, organization, job_title, status) in enumerate(CONTACTS):
        contact_ids[name] = add(
            "contacts",
            long_ago,
            name=name,
            email=f"{name.lower().replace(' ', '.')}@example.com",
            phone=f"(206) 555-01{index + 10:02}",
            job_title=job_title,
            status=status,
            organization_id=organization_ids[organization],
        )

    def add_deal(stage, name, organization, contact, dollars, expected, moves, *, closed=None, probability=None):
        """`moves` is each stage the deal moved to after New, with the date."""
        open_stages = [FIRST_STAGE, *(moved_to for moved_to, _ in moves if moved_to in OPEN_STAGES)]
        started = min([day for _, day in moves] + [today - timedelta(days=60)]) - timedelta(days=20)
        deal_id = add(
            "deals",
            at(started, WORKING_DAY_START),
            name=name,
            organization_id=organization_ids[organization],
            main_contact_id=contact_ids[contact],
            stage=stage,
            last_open_stage=open_stages[-1],
            value_cents=dollars * 100,
            probability=USUAL_PROBABILITY[stage] if probability is None else probability,
            expected_close_date=expected,
            closed_date=closed,
            position=sum(deal["stage"] == stage for deal in rows["deals"]),
        )
        from_stage = FIRST_STAGE
        for index, (to_stage, day) in enumerate(moves):
            # 9:40, 10:55, 12:10 and so on
            changed_at = at(day, time(9 + (40 + index * 75) // 60, (40 + index * 75) % 60))
            add(
                "stage_changes",
                changed_at,
                deal_id=deal_id,
                from_stage=from_stage,
                to_stage=to_stage,
                changed_at=changed_at,
            )
            from_stage = to_stage
        return deal_id

    for stage, name, organization, contact, dollars, expected_in, probability, moved_days_ago in OPEN_DEALS:
        moves = [(OPEN_STAGES[index + 1], today - timedelta(days=days)) for index, days in enumerate(moved_days_ago)]
        deal_id = add_deal(
            stage,
            name,
            organization,
            contact,
            dollars,
            today + timedelta(days=expected_in),
            moves,
            probability=probability,
        )
        for kind, days_ago, clock_time, description, follow_up_in, done in OPEN_DEAL_ACTIVITIES[name, organization]:
            follow_up_date = None if follow_up_in is None else today + timedelta(days=follow_up_in)
            happened_at = at(today - timedelta(days=days_ago), time.fromisoformat(clock_time))
            add_activity(happened_at, kind, description, follow_up_date, done, deal_id=deal_id)

    closed_deals = [
        (WON, name, organization, contact, dollars, _month_back(today, months, day), OPEN_STAGES[-1])
        for name, organization, contact, dollars, months, day in WON_DEALS
    ] + [
        (LOST, name, organization, contact, dollars, today - timedelta(days=days), last_stage)
        for name, organization, contact, dollars, days, last_stage in LOST_DEALS
    ]
    for index, (stage, name, organization, contact, dollars, closed, last_stage) in enumerate(closed_deals):
        days_before = (30 + index % 5 * 3, 18 + index % 4 * 2, 7 + index % 3 * 2)
        passed = OPEN_STAGES[1 : OPEN_STAGES.index(last_stage) + 1]
        moves = [(moved_to, closed - timedelta(days=days)) for moved_to, days in zip(passed, days_before)]
        expected = closed + timedelta(days=index % 7 * 4 - 6)
        deal_id = add_deal(
            stage, name, organization, contact, dollars, expected, [*moves, (stage, closed)], closed=closed
        )
        for kind, days, clock_time, description, follow_up_after in CLOSED_DEAL_ACTIVITIES[name, organization]:
            day = closed - timedelta(days=days)
            follow_up_date = None if follow_up_after is None else day + timedelta(days=follow_up_after)
            add_activity(
                at(day, time.fromisoformat(clock_time)),
                kind,
                description,
                follow_up_date,
                follow_up_date is not None,
                deal_id=deal_id,
            )

    for name, contact_activities in CONTACT_ACTIVITIES.items():
        for kind, days_ago, clock_time, description, follow_up_in, done in contact_activities:
            follow_up_date = None if follow_up_in is None else today + timedelta(days=follow_up_in)
            happened_at = at(today - timedelta(days=days_ago), time.fromisoformat(clock_time))
            add_activity(happened_at, kind, description, follow_up_date, done, contact_id=contact_ids[name])

    return rows
