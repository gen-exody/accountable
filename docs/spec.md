# Spec: the Accountable MVP

The requirements and design for the MVP described in `docs/intent.md`, using the stack in `docs/TECH_STACK.md` and the `brand` skill.

## Concerns

None open. These were raised with the first draft and are settled:

| Concern | Decision | Where |
|---|---|---|
| The close date of a reopened deal (the open question in the intent) | The expected close date it had before comes back | D5 |
| A follow-up has no text of its own saying what to do | No "Next step" field in the MVP. The dashboard shows the activity's description | B2 |
| White text on Raspberry and Cerulean is hard to read when small | Slightly darker shades behind small white text | Colors |
| There are six stages and five brand colors | Won is Midnight and Lost is Sea Mist, so Raspberry stays the alert color | Colors |
| The intent doesn't give each stage's usual probability | 10%, 25%, 50%, 75%, 100% and 0% | Terms |
| Sample data goes stale | Run `npm run seed` on the day of a demo | S6 |
| The first start needs some setup | Node.js and uv are installed first, and `npm run dev` does the rest | Starting, resetting and clearing |
| The intent asks for a command to clear the data, and the stack document has none | `npm run clear` | Starting, resetting and clearing |
| The drag-and-drop library hasn't had a release for a while | Use it. It was tried early in the build and works | Frontend libraries |

## Requirements

The numbers are for the plan and the tests to refer to.

### Terms

- **Open deal:** its stage is New, Qualified, Proposal or Negotiation.
- **Closed deal:** its stage is Won or Lost.
- **Late deal:** an open deal whose expected close date is before today. A deal expected today isn't late.
- **Usual probability of close:** New 10%, Qualified 25%, Proposal 50%, Negotiation 75%, Won 100%, Lost 0%.
- **Expected revenue:** value times probability of close. Totals are added up exactly and rounded only for display.
- **Today:** the date on the computer running Accountable.

### All screens

| No. | Requirement |
|---|---|
| A1 | The navigation shows Dashboard, Organizations, Contacts, Deals and Pipeline, in that order, and marks the current section. The dashboard is the landing page. |
| A2 | Every screen and every record has its own web address, so refresh, Back and bookmarks work. |
| A3 | Adding and editing happen in a dialog over the current screen. A problem with a field is explained next to that field, and nothing typed is lost. |
| A4 | After a save or delete, a short message confirms it, and every figure and list on the screen is up to date. |
| A5 | If a change can't be saved, the screen goes back to the saved state and says what went wrong. If the backend can't be reached, the screen says so and offers "Try again". |
| A6 | With no data, each screen looks finished, says what belongs there and has a button to add the first record. On the dashboard, the opening line becomes "Add your first deal to see how sales are going.", with the buttons "Add deal" and "Add contact", and each panel stays in place with a short message of its own. |
| A7 | An address for a record that doesn't exist shows "We couldn't find that contact" (or organization, or deal) and a link back to the list. |
| A8 | Everything can be done with the keyboard, including moving a card on the pipeline. |
| A9 | If the same record is edited in two browser tabs, the last save wins. |

### Tables: Organizations, Contacts and Deals

| No. | Requirement |
|---|---|
| L1 | Clicking a column heading sorts by it, and clicking again reverses the order. An arrow shows the current sort. Empty values always come last. Stages sort in pipeline order. |
| L2 | The search box filters as you type, ignoring upper and lower case, across the columns marked "searched" below. |
| L3 | When nothing matches, the table says so and offers "Clear search". |
| L4 | Each table has an Add button, and each row has Edit and Delete. Clicking a row opens the record's page. |
| L5 | The search, sort and filter are kept in the web address, so they're still there after opening a record and going Back. |
| L6 | A table shows every row, with no pages, and stays quick with 1,000 records. |

| Table | Columns | Searched | First sorted by |
|---|---|---|---|
| Organizations | Name, Industry, Website, Contacts (count), Open deals (count) | Name, Industry, Website | Name |
| Contacts | Name, Job title, Organization, Email, Phone, Status | All except Status | Name |
| Deals | Name, Organization, Main contact, Stage, Value, Probability, Close date | Name, Organization, Main contact | Stage, then close date, soonest first |

### Organizations

| No. | Requirement |
|---|---|
| O1 | An organization's page shows its details, its contacts and its deals. Each contact and deal links to its own page. |
| O2 | The website opens in a new tab. An address typed without `https://` still works. Only web addresses are accepted. |

### Contacts

| No. | Requirement |
|---|---|
| C1 | A filter above the table shows All, Leads, Qualified or Customers, with the number in each. It works together with the search. |
| C2 | A contact's page shows their details, their organization, the deals where they're the main contact, and their timeline. |

### Deals

| No. | Requirement |
|---|---|
| D1 | A deal's page shows its details, with links to its organization and main contact, and its timeline. |
| D2 | When a deal's stage changes, its probability becomes the new stage's usual one. In the form this happens as soon as the stage is picked, and it can be changed again before saving. |
| D3 | A probability set by hand stays until the stage changes. Won is always 100% and Lost always 0%: the form doesn't let it be changed, and the backend sets it whatever it's sent. |
| D4 | When a deal becomes Won or Lost, its close date becomes today. This includes a move from one to the other. |
| D5 | When a closed deal goes back to an open stage, the expected close date it had before comes back, with no question asked. If that date has passed, the deal is late straight away. |
| D6 | When a deal is Won, its main contact's status becomes customer. The same happens when a won deal is given a different main contact. Reopening the deal doesn't change the status back. |
| D7 | The close date can be edited at any time. For a closed deal it can't be later than today. |
| D8 | A late deal has a "Late" badge in the Deals table, on its page and on its pipeline card. |
| D9 | D2 to D7 work the same whether the stage changes on the pipeline or in the form. |

### Pipeline

| No. | Requirement |
|---|---|
| P1 | The board has six columns: New, Qualified, Proposal, Negotiation, Won and Lost. A card shows the deal's name, organization, value, probability and close date. Clicking a card opens the deal. |
| P2 | A card can be dropped anywhere in any column, including higher or lower in its own, and is still there after a refresh. |
| P3 | Dropping a card in another column changes the deal's stage. Moving it within its column changes only its place. |
| P4 | The top of the board shows the total value and expected revenue of the open deals. Each column shows its own number of deals, total value and expected revenue. |
| P5 | All these figures change as soon as the card is dropped, without waiting for the backend. |
| P6 | Each column has an Add button that opens the deal form at that stage. The new deal goes to the top of the column, and so does a deal whose stage is changed from its form. |
| P7 | A long column scrolls by itself, and its heading and figures stay in view. |

### Activities, follow-ups and timelines

| No. | Requirement |
|---|---|
| T1 | A contact's page and a deal's page each have a form to log a note, call or email. The date and time start at now and can be set earlier, but not in the future. Plans go in the follow-up date, which is optional. |
| T2 | Each change of stage adds an entry by itself, such as "Moved from Proposal to Negotiation". These entries can't be edited or deleted. Adding a deal or moving a card within its column adds none. |
| T3 | A timeline shows the newest entry first. A contact's timeline includes the activities and stage changes of the deals where they're the main contact now, each labelled with the deal's name and linked to it. |
| T4 | Activities can be edited and deleted from any timeline they appear in. Deleting asks first. |
| T5 | A follow-up can be marked done, and back to not done, on the dashboard and in the timeline. |

### Dashboard

The dashboard has two jobs, in this order: say what needs doing today, and show how sales are going.

| No. | Part | What it shows |
|---|---|---|
| B1 | Opening line | One sentence on what needs doing today, such as "2 follow-ups are due today, 3 are overdue and 2 deals are late." When there's nothing: "You're up to date." |
| B2 | Needs attention | **Overdue:** follow-ups past their date, and late deals, longest overdue first. **Today:** follow-ups due today. **Coming up:** all later follow-ups, soonest first. A follow-up's row shows the activity's type and description, the contact or deal it's for, and the follow-up date. A late deal's row shows its name, organization, value and expected close date. Each row links to the record. Follow-ups can be marked done here. |
| B3 | Four figures | Revenue won this month and deals won this month, each with last month's figure beside it. Open pipeline, with the number of deals. Expected revenue. |
| B4 | Revenue won (line chart) | Revenue won in each of the last 12 months, including this one. |
| B5 | Deals won (bar chart) | The number of deals won in each of the same 12 months. |
| B6 | Sales funnel | The total value that reached each of New, Qualified, Proposal, Negotiation and Won. An open deal counts in its stage and every one before it. A won deal counts in all five. A lost deal counts up to the open stage it was in last. A deal added as Lost counts in New only. |
| B7 | Open pipeline by stage | For each open stage, the total value and how much of it is expected revenue. |
| B8 | Recent activity | The 10 newest activities and stage changes, each linked to its contact or deal. |

| No. | Requirement |
|---|---|
| B9 | A won deal counts in the month of its close date. |
| B10 | The open pipeline and expected revenue match the figures at the top of the pipeline board. |
| B11 | On a 1440 by 900 screen, the opening line, the four figures and the start of Needs attention are visible without scrolling. |

### Deleting

Deleting asks first, says what will happen, using real numbers, and has the buttons "Cancel" and "Delete".

| No. | Deleting | What goes with it | What stays | Example |
|---|---|---|---|---|
| X1 | An organization | Nothing | Its contacts and deals, with no organization | "Delete Harbor Foods? Its 3 contacts and 2 deals stay, with no organization." |
| X2 | A contact | Activities logged on the contact | Their deals, with no main contact, and those deals' activities | "Delete Maya Chen? 5 activities will be deleted too. 2 deals stay, with no main contact." |
| X3 | A deal | Activities logged on the deal and its stage changes | Its organization and main contact | "Delete Harbor Foods renewal? Its 4 activities and its history will be deleted too." |
| X4 | An activity | Its follow-up | The contact or deal | "Delete this call? Its follow-up will be deleted too." |

### Fields

Only the required fields must be filled in. Spaces at the start and end are removed. Two records can have the same name.

| Record | Field | Rules |
|---|---|---|
| Organization | Name | Required, up to 200 characters |
| | Website, Industry | Optional, up to 200 characters |
| | Notes | Optional, up to 5,000 characters |
| Contact | Name | Required, up to 200 characters |
| | Email | Optional, must look like an email address |
| | Phone, Job title | Optional, up to 200 characters |
| | Organization | Optional, picked from a list you can search |
| | Status | Lead, Qualified or Customer. Starts as Lead |
| Deal | Name | Required, up to 200 characters |
| | Value | Required, US dollars and cents, from 0 to $1,000,000,000 |
| | Close date | Required. Labelled "Expected close date" for an open deal and "Close date" for a closed one, where it starts as today |
| | Stage | Starts as New, or as the pipeline column it was added from |
| | Probability | Whole number from 0 to 100. Starts at the stage's usual one |
| | Organization, Main contact | Optional, each picked from a list you can search. The contact can belong to a different organization |
| Activity | Type | Note, Call or Email. Starts as Note |
| | Description | Required, up to 5,000 characters |
| | When it happened | Required, starts as now, not in the future. The backend allows five minutes, because the clocks of the browser and the backend can differ slightly |
| | Follow-up date | Optional |
| | Done | Only when there's a follow-up date |

### Sample data

| No. | Requirement |
|---|---|
| S1 | It has about 15 organizations in at least 6 industries, 40 contacts, 45 deals and 80 activities, with believable names and descriptions. The companies and people are invented, and email addresses use `example.com`. |
| S2 | It has contacts at every status and deals at every stage. Deals were won in each of the last 12 months, including at least one this month, whatever day it's loaded. Open deals close over the next 4 months, and 3 or 4 are late. |
| S3 | A few follow-ups are overdue, at least two are due today and several are due in the next two weeks. |
| S4 | It's the same every time, apart from the dates, which are set around the day it's loaded. |
| S5 | It obeys every rule in this spec. For example, the main contacts of won deals are customers, and stage changes lead to the stage each deal is in. |
| S6 | The dates don't move by themselves, because that would change records the user may have edited. A month after loading, most follow-ups are overdue and most open deals are late, so run `npm run seed` on the day of a demo. |

### Starting, resetting and clearing

Node.js and uv have to be installed first. The first start needs the internet to download the packages. After that, Accountable works offline.

| Command | What it does |
|---|---|
| `npm run dev` | Installs the packages if they're missing, starts the backend and frontend, and prints the address to open. The very first start loads the sample data. |
| `npm run seed` | Deletes everything and loads fresh sample data. |
| `npm run clear` | Deletes everything. Accountable stays empty until something is added, including after a restart. |
| `npm test` | Runs all the tests, on a database of their own. |

All four work the same on Mac, Linux and Windows. `seed` and `clear` run straight away without asking, and what they delete can't be recovered. They also work while the app is running, and the browser shows the result after a refresh.

## Design: look and feel

The `brand` skill decides. This section applies it to this product.

### Chosen look

Of the three mockups in `docs/mockups/`, the choice is **mockup 2, One screen**. The app should look like it.

- The mockup: `2-one-screen.html`, with its styles and data in `shared/`
- Screenshots at 1440 by 900: `2-one-screen-dashboard.png` and `2-one-screen-pipeline.png`

Why:

- It's the only one that shows what needs doing and all four charts on the first screen, and those are the intent's two most important outcomes: a striking first impression, and knowing exactly what needs doing today.
- The narrow sidebar leaves room for all six pipeline columns.
- The tinted columns and probability bars make each stage, and how likely each deal is, easy to see at a glance.

Its weak spot is that it's dense, and a long task list scrolls inside its panel. The opening line always gives the number of tasks due and overdue, and each group's heading stays in view while its tasks scroll.

What it settles:

| Part | Design |
|---|---|
| Navigation | A 96px Midnight sidebar on every page, with the name at the top and an icon above each section's label. The current section is Sea Green. |
| Dashboard | From the top: the opening line, then the four figures in one panel. Below them, Needs attention on the left, Recent activity on the right, and the four charts two by two in between: revenue won and the sales funnel, then deals won and the open pipeline. |
| Dashboard height | It fills the window and the page doesn't scroll. The charts grow and shrink to fit, and the two lists scroll inside their panels. In a window less than 720px high, the page scrolls instead. |
| Sales funnel | Centered, with the stage's name on the left and its value on the right. |
| Open pipeline by stage | Upright bars, with the total above and the expected revenue below the stage's name. |
| Pipeline | One panel across the top with the board's totals. Below it, each column is a pale tint of its stage's color, down to the bottom of the window. |
| Pipeline card | Compact, in this order: name, organization, value with the "Late" badge, probability as a bar and a number, close date. |

The mockup doesn't show the tables, the record pages, the forms, the empty screens or a card being dragged. They use the same sidebar, panels, type and spacing. Mockups 1 and 3 are kept only for reference.

### Fonts

| Font | Used for |
|---|---|
| Instrument Sans | Headings, body text, labels and buttons |
| Instrument Serif | The dashboard's opening line and the message on empty screens, nowhere else |
| JetBrains Mono | Money, percentages, counts, and dates in tables and on cards |

The fonts are packaged with the app, not loaded from Google's servers, so they work offline.

### Colors

| Use | Color |
|---|---|
| Page background | `#F0F4F5` |
| Panels, cards and dialogs | White, rounded, no outline |
| Sidebar | Midnight `#073B4C`, Sea Mist `#CDD8DB` text. The current section is Sea Green with Midnight text |
| Pipeline columns | The stage's color mixed with white: 26% for the open stages, 16% for Won, 55% for Lost |
| Text | Midnight `#073B4C` |
| Secondary text | `#456C79` |
| Main button | Sea Green `#06D6A0`, Midnight text |
| Links | `#0F7698` (darkened Cerulean) |
| Delete button, "Late" and "Overdue" badges | `#D91342` (darkened Raspberry), white text |
| "Today" badge | Marigold `#FFC145`, Midnight text |
| Green text, such as "Done" | `#037D5D` (darkened Sea Green) |
| Outline of form fields | `#7C97A0` |
| Keyboard focus | A 2px Cerulean `#118AB2` outline |

| Stage | Color |
|---|---|
| New | Sea Green `#06D6A0` |
| Qualified | Marigold `#FFC145` |
| Proposal | Coral `#F78C6B` |
| Negotiation | Cerulean `#118AB2` |
| Won | Midnight `#073B4C` |
| Lost | Sea Mist `#CDD8DB` |

- A stage has the same color everywhere. In tables and column headings it's a colored dot beside the stage's name in Midnight.
- Text has a contrast of at least 4.5:1 with its background, or 3:1 when it's large (24px, or 19px bold). Field outlines and focus outlines have at least 3:1.
- Color is never the only signal. Badges have words, and stages have names.
- No colored edge on one side of a panel, card or column, no line across the top of the page, and no gradient fills.

### Charts

- Sea Green, Marigold and Coral are pale against white, and Marigold and Coral are close to each other. Every bar and funnel step therefore has its name and figure printed beside it.
- The revenue line is `#037D5D`, so it stands out on white, with a flat pale green fill below it. The deals won bars are Sea Green.
- The funnel and the open pipeline use the stage colors. In the open pipeline, the full bar is the total value in a pale tint, and the solid part is the expected revenue.
- Each chart has one scale, light grid lines and exact figures on hover.

### Layout

- Made for screens 1280px wide and up. All six pipeline columns fit from 1280px. In a narrower window the whole page scrolls sideways, not the board, because the drag-and-drop library doesn't support a scrolling column inside a scrolling board.
- A dragged card lifts and follows the pointer, the other cards make room, and the column under it is highlighted.
- Movement is brief (under 250ms) and is turned off when the computer is set to reduce motion.

### Wording

- Plain business English, short labels, no exclamation marks and no emojis.
- Buttons say what they do: "Add contact", "Save", "Delete".
- Money looks like `$12,500`, with cents only when there are some. Expected revenue is always shown in whole dollars, with half a dollar rounded up. Charts and cards may shorten large amounts, such as `$1.2M`. Dates look like `Dec 28, 2026`.
- Empty screens say what to do next: "No contacts yet. Add the first person you deal with."

## Design: technical

### Architecture

Accountable has three parts: a React frontend in the browser, a FastAPI backend, and one SQLite file. The frontend shows data and collects input. The backend holds all the business rules and is the only part that reads or writes the file.

```mermaid
flowchart TB
    subgraph browser["Browser (React)"]
        shell["App shell<br/>navigation and messages"]
        subgraph pages["Pages"]
            direction TB
            p1["Dashboard"]
            p2["Organizations"]
            p3["Contacts"]
            p4["Deals"]
            p5["Pipeline"]
        end
        shared["Shared components<br/>table, forms, timeline"]
        query["Data layer<br/>TanStack Query"]
        shell --> pages
        pages --> shared
        pages --> query
        shared --> query
    end

    subgraph server["Backend (FastAPI)"]
        routes["API routes<br/>check fields, return JSON"]
        rules["Business rules<br/>stages, deleting, figures"]
        data["Data access<br/>SQLAlchemy Core"]
        routes --> rules
        rules --> data
    end

    db[("SQLite file")]
    commands["npm run seed<br/>npm run clear"]

    query <-->|"JSON at /api"| server
    commands --> data
    data <--> db

    classDef front fill:#CDF7EC,stroke:#037D5D,color:#073B4C
    classDef back fill:#FFF3DA,stroke:#946300,color:#073B4C
    classDef store fill:#CFE8F0,stroke:#0F7698,color:#073B4C
    class shell,p1,p2,p3,p4,p5,shared,query front
    class routes,rules,data back
    class db,commands store
    style browser fill:none,stroke:#7C97A0
    style pages fill:none,stroke:#7C97A0
    style server fill:none,stroke:#7C97A0
```

- The frontend is in `frontend/` and the backend in `backend/`.
- Each layer talks only to the next one. Pages never call the API directly, and routes never touch the database directly.
- The business rules are ordinary Python functions, so they can be tested without a browser or a web server.
- `npm run dev` starts the frontend through Vite, which passes `/api` requests on to the backend. The browser sees a single address.
- Both parts listen only on `127.0.0.1`, so other computers can't reach them. They answer only to `localhost` and `127.0.0.1`, so a website that points its own name at this computer can't either.

### Pages and components

| Page | Address | Main components | Loads |
|---|---|---|---|
| Dashboard | `/` | `OpeningLine`, `NeedsAttention`, `StatTiles`, `RevenueChart` (line), `DealsWonChart` (bar), `SalesFunnel`, `OpenPipelineChart`, `RecentActivity` | `/api/dashboard` |
| Organizations | `/organizations` | `RecordTable`, `OrganizationForm`, `DeleteDialog` | `/api/organizations` |
| One organization | `/organizations/:id` | Details, `LinkedRecords` (contacts, deals), `OrganizationForm`, `DeleteDialog` | `/api/organizations/{id}` |
| Contacts | `/contacts` | `StatusFilter`, `RecordTable`, `ContactForm`, `DeleteDialog` | `/api/contacts` |
| One contact | `/contacts/:id` | Details, `LinkedRecords` (organization, deals), `ActivityForm`, `Timeline`, `ContactForm`, `DeleteDialog` | `/api/contacts/{id}` |
| Deals | `/deals` | `RecordTable`, `DealForm`, `DeleteDialog` | `/api/deals` |
| One deal | `/deals/:id` | Details, `LinkedRecords` (organization, main contact), `ActivityForm`, `Timeline`, `DealForm`, `DeleteDialog` | `/api/deals/{id}` |
| Pipeline | `/pipeline` | `PipelineBoard`, `PipelineColumn`, `DealCard`, `BoardTotals`, `DealForm` | `/api/deals`, `/api/stages` |

These components are shared, so each behavior is built once and looks the same everywhere:

| Component | What it does | Used on |
|---|---|---|
| `AppShell` | Navigation, the space the page appears in, and the short messages after a save | Every page |
| `RecordTable` | Search, sorting, the Add button, and Edit and Delete on each row (L1 to L6) | The three tables |
| `OrganizationForm`, `ContactForm`, `DealForm` | Add and edit a record in a dialog (A3). `DealForm` also loads `/api/stages`, for the usual probabilities (D2) | The record's table and page. `DealForm` is on the pipeline too |
| `ActivityForm` | Logs an activity on the page, and edits one in a dialog | A contact's and a deal's page |
| `RecordPicker` | A list you can search, to pick an organization or a contact. It loads that list when a form opens | `ContactForm`, `DealForm` |
| `Timeline` | Activities and stage changes, newest first, with edit, delete and done (T2 to T5) | A contact's and a deal's page |
| `DeleteDialog` | Asks first and says what will happen, using the counts from the record's own address (X1 to X4) | Everywhere something can be deleted |
| `StageLabel`, `LateBadge` | The stage's dot and name, and the "Late" badge | Deals, a deal's page, Pipeline, Dashboard |
| `EmptyState` | What an empty screen says, with its Add button (A6) | Every page |

### Main flows

#### Opening a page and saving a change

Every page and form follows this pattern. After any save or delete, everything already loaded counts as out of date, and what's on the screen is loaded again. With this much data that's fast, and no figure is left behind (A4).

```mermaid
sequenceDiagram
    actor User
    participant Page as Page or form
    participant Query as Data layer
    participant API as Backend
    participant DB as SQLite

    User->>Page: Opens a page
    Page->>Query: Asks for its data
    Query->>API: GET
    API->>DB: Reads
    DB-->>API: Rows
    API-->>Query: JSON
    Query-->>Page: Shows it

    User->>Page: Saves a form
    Page->>Page: Quick check of the fields
    Page->>Query: Sends the change
    Query->>API: POST or PATCH
    API->>API: Checks the fields, applies the rules
    alt The change is accepted
        API->>DB: Writes everything in one transaction
        API-->>Query: The saved record
        Query->>API: Loads what's on the screen again
        API-->>Query: JSON
        Query-->>Page: Closes the form, shows a message
    else A field breaks a rule
        API-->>Query: 422 with the field's name
        Query-->>Page: Shows the problem next to the field
    end
```

#### Moving a deal to Won on the pipeline

The board changes first and the backend confirms afterwards, so a drag feels instant (P5).

```mermaid
sequenceDiagram
    actor User
    participant Board as PipelineBoard
    participant Query as Data layer
    participant API as Backend
    participant DB as SQLite

    User->>Board: Drops the card in Won
    Board->>Query: Moves the deal to its new place
    Query-->>Board: Card, probability and totals change at once
    Query->>API: POST /api/deals/{id}/move
    API->>API: Stage-change function applies D2 to D6
    Note over API: Probability 100%, close date today,<br/>main contact becomes a customer
    alt Saved
        API->>DB: Deal, contact, stage change and card positions, in one transaction
        API-->>Query: The saved deal
        Query->>API: Loads the board again
        API-->>Query: JSON
        Query-->>Board: Confirmed figures
    else Not saved
        API-->>Query: Error, or no answer
        Query-->>Board: Card goes back, with a message
    end
```

The dashboard, the Deals table and the contact's page load fresh data the next time they're opened, so they show the win too.

#### Starting the app

```mermaid
flowchart LR
    dev["npm run dev"] --> installed{"Packages<br/>installed?"}
    installed -->|No| install["Install them"]
    install --> start["Start backend<br/>and frontend"]
    installed -->|Yes| start
    start --> tables{"Database<br/>has tables?"}
    tables -->|"No: first start"| sample["Create them, load<br/>the sample data"]
    tables -->|"Yes, even if empty"| keep["Leave the<br/>data alone"]
    sample --> ready["Print the<br/>address to open"]
    keep --> ready

    classDef step fill:#CDF7EC,stroke:#037D5D,color:#073B4C
    classDef choice fill:#FFF3DA,stroke:#946300,color:#073B4C
    class dev,install,start,sample,keep,ready step
    class installed,tables choice
```

### Frontend libraries

Use the current version of each at build time, recorded in `package-lock.json`. Several have had major releases recently, so check their current documentation.

| Job | Library |
|---|---|
| Pages and addresses | React Router |
| Loading and saving data | TanStack Query |
| Tables | TanStack Table |
| Pipeline drag and drop | `@hello-pangea/dnd` |
| Charts | Recharts |
| Forms and their checks | React Hook Form with Zod |
| Dialogs, menus and lists you can search | shadcn/ui |
| Styling | Tailwind CSS, with the brand's colors and fonts as its theme |
| Icons | Lucide |
| Fonts | Fontsource packages |

`@hello-pangea/dnd` is made for boards like this one and supports React 19, but its last release was in February 2025. It was tried early in the build, in the real layout, and works: by mouse and keyboard, with long columns, slow saves and React's strict mode. It needs three things: only the columns scroll, never the board; each column is a whole number of pixels wide, or the arrow keys can't move a card to another column; and the board keeps its own copy of the cards. If it stops working, the alternative is `@dnd-kit/react`, the active successor to `@dnd-kit/core`, though still before version 1.0.

### Data

Five tables. IDs are whole numbers, and every table has a `created_at` time.

| Table | Columns |
|---|---|
| `organizations` | `name`, `website`, `industry`, `notes` |
| `contacts` | `name`, `email`, `phone`, `job_title`, `status`, `organization_id` |
| `deals` | `name`, `organization_id`, `main_contact_id`, `stage`, `last_open_stage`, `value_cents`, `probability`, `expected_close_date`, `closed_date`, `position` |
| `activities` | `type`, `contact_id` or `deal_id` (exactly one), `description`, `happened_at`, `follow_up_date`, `done` |
| `stage_changes` | `deal_id`, `from_stage`, `to_stage`, `changed_at` |

- **Two dates for a deal.** `expected_close_date` is kept when a deal closes, and `closed_date` is filled in only while it's closed. That's how the expected date can come back (D5). The user and the API see a single `close_date`: the closed date for a closed deal, otherwise the expected one. A deal added as Won or Lost gets the same date in both.
- **`last_open_stage`** is the open stage the deal was in most recently, or New if it was added as Won or Lost. The funnel needs it for lost deals (B6).
- **`position`** is the card's place in its column, counting from 0. A move renumbers the columns it affects.
- **Money** is stored in whole cents, so totals are exact.
- **Times** are stored in UTC and shown in local time. Close dates and follow-up dates are plain calendar dates.
- **Deleting** clears the links and deletes the activities in one transaction, so it happens completely or not at all. The database also enforces the links. In SQLite this has to be switched on for each connection, using the setting in SQLAlchemy's documentation. That's the only exception to "no raw SQL".

### Business rules in the backend

- One function changes a deal's stage. It applies D2 to D6, writes the stage change and updates the positions, all in one transaction. The pipeline and the deal form both use it.
- One function gives today's date, so tests can set it. The backend works out which deals are late and which follow-ups are overdue, and the frontend only displays the result.
- The stages and their usual probabilities are defined once, in the backend.
- The backend checks every field itself. The checks in the forms are there for quick feedback.

### API

| Address | Methods | Purpose |
|---|---|---|
| `/api/dashboard` | GET | Everything on the dashboard |
| `/api/stages` | GET | The stages, in order, with their usual probabilities |
| `/api/organizations`, `/api/contacts`, `/api/deals` | GET, POST | List all, add one |
| `/api/organizations/{id}`, `/api/contacts/{id}`, `/api/deals/{id}` | GET, PATCH, DELETE | One record with its linked records, timeline and the counts for the delete message; edit; delete |
| `/api/deals/{id}/move` | POST | Move a card: the new `stage`, and `before_deal_id`, the card it goes above (none for the end of the column). If that card has since left the column, which can happen with two tabs open, the move is refused with a message and the board loads again |
| `/api/activities` | POST | Log an activity |
| `/api/activities/{id}` | PATCH, DELETE | Edit, mark done or delete |

- The lists return every record, and the browser does the searching, sorting and filtering.
- The pipeline uses the deals list. Its totals are worked out in the browser from the cards, which is how they change at once (P5). The dashboard's are worked out in the backend, and a test checks that the two agree (B10).
- When an edit changes a deal's stage, the rules set the probability and close date, unless the request includes its own.
- A deal from the API also has `expected_close_date`, which can only be read. The form and the board use it to show the date that comes back when a deal reopens (D5), before anything is saved.
- A field that breaks a rule returns 422 with the name of the field. A record that doesn't exist returns 404.

### The database file

- It lives in `backend/data/accountable.db`, which Git ignores. An environment variable can point to another file, which is how the tests use their own.
- When the backend starts and finds no tables, it creates them and loads the sample data. `npm run clear` empties the tables but keeps them, so a cleared database is never refilled.
- `npm run seed` rebuilds the tables as well as the data. It's also the way to pick up a change to the tables during the build, as the MVP has no migrations.

### Tests

`docs/plan.md` will list them. At least:

- **Backend, pytest:** every numbered rule under Deals, Deleting and Dashboard, and S2 to S5 for the sample data.
- **Frontend, Vitest:** the pipeline's totals, the display of money and dates, and the form checks.
- **End to end, Playwright:** success criteria 1 to 6 in the intent, including a restart. Any error in the browser's console fails the test.

## How this meets the success criteria

| Criterion in the intent | Covered by |
|---|---|
| 1. Start with one command, sample data on every screen | `npm run dev`, A1, S1 to S5 |
| 2. Add, find, sort, edit and delete; reset and clear | A3 to A6, L1 to L6, X1 to X4, Fields, `npm run seed`, `npm run clear` |
| 3. Filter contacts, see linked records | C1, C2, O1, D1 |
| 4. The pipeline | P1 to P7, D2 to D9 |
| 5. Timelines and follow-ups | T1 to T5, B2 |
| 6. The dashboard's figures match the data | B3 to B10 |
| 7. Sharp, on brand, visually stunning | Design: look and feel, B4 to B7 |
| 8. Used end to end in a real browser | A person does this before the MVP is called done |

## Not in the MVP

The list under Constraints in `docs/intent.md` applies in full: no sign-in, dark mode, phone layout, AI, integrations, other currencies, extra reports, tags, custom fields, changes to the stages, or import and export.
