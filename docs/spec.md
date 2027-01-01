# Spec: Accountable

What Accountable does today, how it looks and how it's built. This file is the authority on all three, so a change to the product updates it too. Each change also has an intent and a plan in `docs/changes/`, which say why and how that change was made.

The stack is in `docs/TECH_STACK.md` and the brand is in the `brand` skill.

## The problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies the business deals with, who its contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

## The product

Accountable is a sales CRM for one person, running on their own computer. It covers the everyday essentials, and it's the first part of what will become a full business management system, including ERP.

It's designed for a salesperson who uses it every day on a laptop or desktop. For now it's a demo, built to a professional standard, and nobody relies on it for real customer data yet.

Two things matter most:

- Someone seeing Accountable for the first time is struck by how polished it looks and feels.
- A salesperson who opens the dashboard knows exactly what needs doing today.

It has five sections:

| Section | What it's for |
|---|---|
| Dashboard | What needs doing today, and how sales are going |
| Organizations | The companies the business deals with |
| Contacts | The people it deals with, including leads and customers |
| Deals | The potential sales, with their stage, value and close date |
| Pipeline | The deals as cards on a board, with one column for each stage |

And four kinds of record:

- **Organization:** a company. It can have many contacts and many deals.
- **Contact:** a person, who can belong to an organization. A lead is a contact with the status Lead, so there's no separate list of leads.
- **Deal:** a potential sale, which can have an organization and a main contact.
- **Activity:** a note, call or email logged on a contact or a deal. With a follow-up date, it's also a task on the dashboard until it's marked done.

Every change is kept, through a refresh of the browser and a restart of the app.

It has a light and a dark mode. It starts in light mode and remembers the choice.

Accountable doesn't have:

- sign-in, user accounts or several users
- a layout for phones
- a mode that follows the computer's own dark mode setting
- AI features
- email, calendar or phone integrations
- currencies other than US dollars
- reports beyond the dashboard
- tags or custom fields
- a way to change the pipeline stages
- importing or exporting data

## Requirements

The code and the tests refer to these numbers, so a number keeps its meaning. A new requirement gets a new number.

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
| A2 | Every screen and every record has its own web address, so refresh, Back and bookmarks work. The browser's tab shows the name of the page or record. |
| A3 | Adding and editing happen in a dialog over the current screen. A problem with a field is explained next to that field, and nothing typed is lost. A click beside the dialog doesn't close it. |
| A4 | After a save or delete, a short message confirms it, and every figure and list on the screen is up to date. |
| A5 | If a change can't be saved, the screen goes back to the saved state and says what went wrong. If the backend can't be reached, the screen says so and offers "Try again", and so does a form, a list to pick from or a delete that can't load its numbers. Anything already on the screen stays, with a note that it may be out of date. |
| A6 | With no data, each screen looks finished, says what belongs there and has a button to add the first record. On the dashboard, the opening line becomes "Add your first deal to see how sales are going.", with the buttons "Add deal" and "Add contact", and each panel stays in place with a short message of its own. |
| A7 | An address for a record that doesn't exist shows "We couldn't find that contact" (or organization, or deal) and a link back to the list. Any other unknown address shows "We couldn't find that page" and a link to the dashboard. |
| A8 | Everything can be done with the keyboard, including moving a card on the pipeline. When a dialog closes, the keyboard is back where it was. |
| A9 | If the same record is edited in two browser tabs, the last save wins. |
| A10 | A button at the bottom of the sidebar, on every page, switches between light and dark mode. The whole screen changes at once, including charts, dialogs and messages, and nothing typed is lost. The first time, it's light mode, whatever the computer is set to. The browser remembers the choice through a refresh and a restart, and the page opens in that mode with no flash of the other. If the browser refuses to store the choice, such as with all site data blocked, the button still works but the choice isn't remembered. `npm run seed` and `npm run clear` don't change it. |

### Tables: Organizations, Contacts and Deals

| No. | Requirement |
|---|---|
| L1 | Clicking a column heading sorts by it, and clicking again reverses the order. An arrow shows the current sort. Empty values always come last. Stages sort in pipeline order, and statuses from Lead to Customer. Text sorts without regard to upper and lower case or accents. Rows with the same value keep the table's first order. |
| L2 | The search box filters as you type, ignoring upper and lower case, across the columns marked "searched" below. |
| L3 | When nothing matches, the table says so and offers "Clear search", or "Show all" when it's the filter that leaves nothing. |
| L4 | Each table has an Add button, and each row has Edit and Delete. Clicking a row opens the record's page. |
| L5 | The search, sort and filter are kept in the web address, so they're still there after opening a record and going Back. Changing them doesn't add to the browser's history, so Back leaves the table instead of undoing each step. |
| L6 | A table shows every row, with no pages, and stays quick with 1,000 records: a search or a sort shows its result within a second. |

| Table | Columns | Searched | First sorted by |
|---|---|---|---|
| Organizations | Name, Industry, Website, Contacts (count), Open deals (count) | Name, Industry, Website | Name |
| Contacts | Name, Job title, Organization, Email, Phone, Status | All except Status | Name |
| Deals | Name, Organization, Main contact, Stage, Value, Probability, Close date | Name, Organization, Main contact | Stage, then close date, soonest first |

### Organizations

| No. | Requirement |
|---|---|
| O1 | An organization's page shows its details, its contacts with their job title and status, and its deals with their stage, value and close date. Each contact and deal links to its own page. |
| O2 | The website opens in a new tab. An address typed without `https://` still works. Only web addresses are accepted. |

### Contacts

| No. | Requirement |
|---|---|
| C1 | A filter above the table shows All, Leads, Qualified or Customers, with the number in each. It works together with the search, and the numbers count only what the search finds. |
| C2 | A contact's page shows their details, their organization, the deals where they're the main contact, and their timeline. The email address and the phone number are links. |

### Deals

| No. | Requirement |
|---|---|
| D1 | A deal's page shows its details, including its expected revenue while it's open, with links to its organization and main contact, and its timeline. |
| D2 | When a deal's stage changes, its probability becomes the new stage's usual one. In the form this happens as soon as the stage is picked, and it can be changed again before saving. |
| D3 | A probability set by hand stays until the stage changes. Won is always 100% and Lost always 0%: the form doesn't let it be changed, and the backend sets it whatever it's sent. |
| D4 | When a deal becomes Won or Lost, its close date becomes today. This includes a move from one to the other. |
| D5 | When a closed deal goes back to an open stage, the expected close date it had before comes back, with no question asked. If that date has passed, the deal is late straight away. |
| D6 | When a deal is Won, its main contact's status becomes customer. The same happens when a won deal is given a different main contact. Reopening the deal doesn't change the status back. |
| D7 | The close date can be edited at any time. For a closed deal it can't be later than today. |
| D8 | A late deal has a "Late" badge in the Deals table, on its page, on its pipeline card, in its form, and where an organization's or a contact's page lists it. |
| D9 | D2 to D7 work the same whether the stage changes on the pipeline or in the form. |

### Pipeline

| No. | Requirement |
|---|---|
| P1 | The board has six columns: New, Qualified, Proposal, Negotiation, Won and Lost. A card shows the deal's name, organization, value, probability and close date. Clicking a card opens the deal. |
| P2 | A card can be dropped anywhere in any column, including higher or lower in its own, and is still there after a refresh. |
| P3 | Dropping a card in another column changes the deal's stage. Moving it within its column changes only its place, and shows no message. |
| P4 | The top of the board shows the total value and expected revenue of the open deals. Each column shows its own number of deals, total value and expected revenue. |
| P5 | All these figures change as soon as the card is dropped, without waiting for the backend. |
| P6 | Each column has an Add button that opens the deal form at that stage. The new deal goes to the top of the column, and so does a deal whose stage is changed from its form. |
| P7 | A long column scrolls by itself, and its heading and figures stay in view. |

### Activities, follow-ups and timelines

| No. | Requirement |
|---|---|
| T1 | A contact's page and a deal's page each have a form to log a note, call or email. The date and time stay at now until they're changed. They can be set earlier, but not in the future. Plans go in the follow-up date, which is optional. |
| T2 | Each change of stage adds an entry by itself, such as "Moved from Proposal to Negotiation". These entries can't be edited or deleted. Adding a deal or moving a card within its column adds none. |
| T3 | A timeline shows the newest entry first. Of two with the same time, the one recorded last comes first. A contact's timeline includes the activities and stage changes of the deals where they're the main contact now, each labelled with the deal's name and linked to it. |
| T4 | Activities can be edited and deleted from any timeline they appear in. Deleting asks first. |
| T5 | A follow-up can be marked done, and back to not done, on the dashboard and in the timeline. Removing the follow-up date also removes the mark. |

### Dashboard

The dashboard has two jobs, in this order: say what needs doing today, and show how sales are going.

| No. | Part | What it shows |
|---|---|---|
| B1 | Opening line | One sentence on what needs doing today, such as "2 follow-ups are due today, 3 are overdue and 2 deals are late." When there's nothing: "You're up to date." |
| B2 | Needs attention | **Overdue:** follow-ups past their date, and late deals, longest overdue first. **Today:** follow-ups due today. **Coming up:** all later follow-ups, soonest first. A follow-up has no text of its own, so its row shows the activity's type and description, the contact or deal it's for, and the follow-up date. A late deal's row shows its name, organization, value and expected close date. Each row links to the record. Follow-ups can be marked done here. One that's marked done stays in its place, crossed through, until you leave the dashboard, so a slip can be undone. |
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

Deleting asks first, says what will happen, using real numbers, and has the buttons "Cancel" and "Delete". When nothing else changes, it says so. Deleting a record from its own page goes back to the list.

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
| | Website, Industry | Optional, up to 200 characters. For a website, that includes the `https://` that's added (O2) |
| | Notes | Optional, up to 5,000 characters |
| Contact | Name | Required, up to 200 characters |
| | Email | Optional, up to 200 characters, must look like an email address |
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

A list you can search shows the first 100 records it finds, and says how many others there are. Contacts can also be found by the name of their organization.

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

Node.js 24 or later and uv have to be installed first. The first start needs the internet to download the packages. After that, Accountable works offline.

| Command | What it does |
|---|---|
| `npm run dev` | Installs the packages if they're missing or out of date, starts the backend and frontend, and prints the address to open. The very first start loads the sample data. If Node.js is too old, uv is missing or a port is taken, it says what to do and stops. Ctrl+C stops both parts. |
| `npm run seed` | Deletes everything and loads fresh sample data. |
| `npm run clear` | Deletes everything. Accountable stays empty until something is added, including after a restart. |
| `npm test` | Runs all the tests, on a database of their own. |

All four are made to work the same on Mac, Linux and Windows. `seed` and `clear` run straight away without asking, and what they delete can't be recovered. They also work while the app is running, and the browser shows the result after a refresh.

Three environment variables change the defaults:

| Variable | Default | What it sets |
|---|---|---|
| `ACCOUNTABLE_DB` | `backend/data/accountable.db` | The database file |
| `ACCOUNTABLE_API_PORT` | 8000 | The backend's port |
| `ACCOUNTABLE_WEB_PORT` | 5173 | The port of the address to open |

## Design: look and feel

The `brand` skill decides. This section applies it to this product.

### Chosen look

The look is **mockup 2, One screen**, chosen from the three in `docs/mockups/`. In light mode, the app should look like it. Dark mode has the same layout, type and spacing, and only the colors change.

- The mockup: `2-one-screen.html`, with its styles and data in `shared/`
- Screenshots at 1440 by 900: `2-one-screen-dashboard.png` and `2-one-screen-pipeline.png`

Why:

- It's the only one that shows what needs doing and all four charts on the first screen, and those are the two things that matter most: a striking first impression, and knowing exactly what needs doing today.
- The narrow sidebar leaves room for all six pipeline columns.
- The tinted columns and probability bars make each stage, and how likely each deal is, easy to see at a glance.

Its weak spot is that it's dense, and a long task list scrolls inside its panel. The opening line always gives the number of tasks due and overdue, and each group's heading stays in view while its tasks scroll.

What it settles:

| Part | Design |
|---|---|
| Navigation | A 96px Midnight sidebar on every page, with the name at the top and an icon above each section's label. The current section is Sea Green. At the bottom, a button in the same style as the sections switches the mode. It says "Dark mode" in light mode and "Light mode" in dark mode. |
| Dashboard | From the top: the opening line, then the four figures in one panel. Below them, Needs attention on the left, Recent activity on the right, and the four charts two by two in between: revenue won and the sales funnel, then deals won and the open pipeline. |
| Dashboard height | It fills the window and the page doesn't scroll. The charts grow and shrink to fit, and the two lists scroll inside their panels. In a window less than 720px high, the page scrolls instead. |
| Sales funnel | Centered, with the stage's name on the left and its value on the right. |
| Open pipeline by stage | Upright bars, with the total above and the expected revenue below the stage's name. |
| Pipeline | One panel across the top with the board's totals. Below it, each column is a tint of its stage's color, pale in light mode and dark in dark mode, down to the bottom of the window. |
| Pipeline card | Compact, in this order: name, organization, value with the "Late" badge, probability as a bar and a number, close date. |

The mockup doesn't show the tables, the record pages, the forms, the empty screens or a card being dragged. They use the same sidebar, panels, type and spacing. Mockups 1 and 3 are kept only for reference.

### Fonts

| Font | Used for |
|---|---|
| Instrument Sans | Headings, body text, labels and buttons |
| Instrument Serif | The dashboard's opening line and the message on empty screens, nowhere else |
| JetBrains Mono | Money, percentages, counts, phone numbers, close dates and follow-up dates |

The fonts are packaged with the app, not loaded from Google's servers, so they work offline.

### Colors

| Use | Light mode | Dark mode |
|---|---|---|
| Page background | `#F0F4F5` | `#04232E` |
| Panels and cards | White, rounded, no outline | Black, rounded, no outline |
| Dialogs, menus and a card being dragged | White, rounded, no outline | `#0A2F3C`, rounded, no outline |
| The page behind a dialog | Dimmed with Midnight at 35% | Dimmed with black at 50% |
| Sidebar | Midnight `#073B4C`, Sea Mist `#CDD8DB` text. The current section is Sea Green with Midnight text | The same |
| Pipeline columns | The stage's color mixed with white: 26% for the open stages, 16% for Won, 55% for Lost | The stage's color mixed with black: 30% for New, Qualified and Proposal, 42% for Negotiation, 26% for Won, 34% for Lost |
| Text | Midnight `#073B4C` | Sea Mist `#CDD8DB` |
| Secondary text | `#456C79` | `#9BB2BA` |
| Main button | Sea Green `#06D6A0`, Midnight text | The same |
| Links | `#0F7698` (darkened Cerulean) | `#4DB3D8` (lightened Cerulean) |
| Delete button, "Late" and "Overdue" badges | `#D91342` (darkened Raspberry), white text | The same |
| Red text, such as a problem with a field or an overdue date | `#D91342` (darkened Raspberry) | `#F4708F` (lightened Raspberry) |
| "Today" badge | Marigold `#FFC145`, Midnight text | The same |
| Green text, such as "Done" | `#037D5D` (darkened Sea Green) | `#5EE6C1` (lightened Sea Green) |
| Outline of form fields | `#7C97A0` | The same |
| Keyboard focus | A 2px Cerulean `#118AB2` outline | A 2px `#4DB3D8` outline |
| Contact status | Midnight text on `#E3EBED` for Lead, `#FFECCB` for Qualified and `#CDF7EC` for Customer | Sea Mist text on `#23444F` for Lead, `#4D3A15` for Qualified and `#024D3A` for Customer |
| Short messages after a save | White text on Midnight, or on `#D91342` when something went wrong | Midnight text on Sea Mist, or white on `#D91342` when something went wrong |
| A chart's figures on hover, and the picked status filter or activity type | White text on Midnight | Midnight text on Sea Mist |

| Stage | Light mode | Dark mode |
|---|---|---|
| New | Sea Green `#06D6A0` | The same |
| Qualified | Marigold `#FFC145` | The same |
| Proposal | Coral `#F78C6B` | The same |
| Negotiation | Cerulean `#118AB2` | The same |
| Won | Midnight `#073B4C` | White |
| Lost | Sea Mist `#CDD8DB` | Gray `#7C97A0` |

- White text on Raspberry and Cerulean is hard to read when it's small, which is why both are darkened. In dark mode, links and red and green text are lightened instead, because they're on dark surfaces.
- There are six stages and five brand colors. In light mode, Won and Lost use Midnight and Sea Mist, so Raspberry stays the alert color. In dark mode, Midnight almost disappears on black, so Won is white and Lost is gray. In both modes, Won stands out more than Lost.
- Within a mode, a stage has the same color everywhere. In tables and column headings it's a colored dot beside the stage's name, which is in the text color.
- In dark mode, Negotiation's column has more of its color than the other open stages. Cerulean is the darkest of the four, and at 30% its column would hardly show against the page.
- In dark mode, a shadow doesn't show on black, so anything that floats over a panel has a lighter surface instead.
- The browser's own parts, such as scrollbars and date pickers, follow the mode too.
- In both modes, text has a contrast of at least 4.5:1 with its background, or 3:1 when it's large (24px, or 19px bold). Field outlines and focus outlines have at least 3:1, with one known exception: in light mode, the focus outline around the pipeline's Add button has 2.87:1 on Negotiation's column and 2.95:1 on Won's.
- Color is never the only signal. Badges have words, and stages have names.
- No colored edge on one side of a panel, card or column, no line across the top of the page, and no gradient fills.

### Charts

- Sea Green, Marigold and Coral are pale against white, and Marigold and Coral are close to each other. Every bar and funnel step therefore has its figure printed beside it.
- The revenue line is the color of green text, so it stands out on the panel, with a flat fill below it and this month's figure on its last point. The fill is `#CDF7EC` in light mode and `#012B20` in dark mode. The deals won bars are Sea Green in both.
- The funnel and the open pipeline use the stage colors. In the open pipeline, the full bar is the total value in a tint, pale in light mode and dark in dark mode, and the solid part is the expected revenue.
- Each chart has one scale, and shows exact figures on hover and with the arrow keys. The two charts by month have faint grid lines.
- Each chart also has its figures in a table that's hidden from view, for screen readers and for the tests.

### Layout

- Made for screens 1280px wide and up. All six pipeline columns fit from 1280px. In a narrower window the whole page scrolls sideways, not the board, because the drag-and-drop library doesn't support a scrolling column inside a scrolling board. In a window less than 560px high, the pipeline page scrolls too.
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

- Each layer talks only to the next one. Pages never call the API directly, and routes never touch the database directly.
- The business rules are ordinary Python functions, so they can be tested without a browser or a web server.
- `npm run dev` starts the frontend through Vite, which passes `/api` requests on to the backend. The browser sees a single address.
- Both parts listen only on `127.0.0.1`, so other computers can't reach them. They answer only to `localhost` and `127.0.0.1`, so a website that points its own name at this computer can't either.
- Every Python command uses `python -I`, so another Python setup on the same computer can't get in the way.

### Where the code is

| Place | What's there |
|---|---|
| `backend/accountable/main.py`, `routes.py`, `schemas.py` | The app and its errors, the addresses, and the fields of each request and response |
| `backend/accountable/rules/` | The business rules, with one file each for organizations, contacts, deals, activities and the dashboard |
| `backend/accountable/db/` | The tables, the connection, the queries, the sample data, and the first start, `seed` and `clear` |
| `backend/accountable/choices.py`, `clock.py`, `settings.py`, `errors.py`, `commands.py` | The fixed lists, today's date, the database's location, what can go wrong, and the command line for `seed` and `clear` |
| `frontend/src/App.tsx`, `pages/` | The addresses, and one file for each page |
| `frontend/src/components/` | The shared components, with `dashboard/`, `pipeline/` and the restyled shadcn/ui components in `ui/` |
| `frontend/src/api/` | The data layer: calls to the backend, and the shapes it returns |
| `frontend/src/lib/` | Plain functions, such as for stages, the board's totals, formats, form checks and wording |
| `frontend/src/index.css` | The brand's colors, fonts and sizes as the Tailwind theme, with every color's value in light and in dark mode |
| `scripts/dev.mjs` | What `npm run dev` runs |
| `e2e/` | The end-to-end tests |

### Pages and components

| Page | Address | Main components | Loads |
|---|---|---|---|
| Dashboard | `/` | `OpeningLine`, `NeedsAttention`, `StatTiles`, `RevenueChart` (line), `DealsWonChart` (bar), `SalesFunnel`, `OpenPipelineChart`, `RecentActivity` | `/api/dashboard` |
| Organizations | `/organizations` | `RecordTable`, `OrganizationForm`, `DeleteDialog` | `/api/organizations` |
| One organization | `/organizations/:id` | `Details`, `LinkedRecords` (contacts, deals), `OrganizationForm`, `DeleteDialog` | `/api/organizations/{id}` |
| Contacts | `/contacts` | `StatusFilter`, `RecordTable`, `ContactForm`, `DeleteDialog` | `/api/contacts` |
| One contact | `/contacts/:id` | `Details`, `LinkedRecords` (organization, deals), `ActivityForm`, `Timeline`, `ContactForm`, `DeleteDialog` | `/api/contacts/{id}` |
| Deals | `/deals` | `RecordTable`, `DealForm`, `DeleteDialog` | `/api/deals` |
| One deal | `/deals/:id` | `Details`, `LinkedRecords` (organization, main contact), `ActivityForm`, `Timeline`, `DealForm`, `DeleteDialog` | `/api/deals/{id}` |
| Pipeline | `/pipeline` | `PipelineBoard`, `PipelineColumn`, `DealCard`, `BoardTotals`, `DealForm` | `/api/deals`, `/api/stages` |
| Page not found | Any other | A message and a link to the dashboard (A7) | Nothing |

These components are shared, so each behavior is built once and looks the same everywhere:

| Component | What it does | Used on |
|---|---|---|
| `AppShell` | Navigation, the button that switches the mode (A10), the space the page appears in, and the short messages after a save | Every page |
| `Page`, `LoadState` | The space beside the sidebar and the tab's name. What a page says when its data can't be loaded or doesn't exist (A5, A7) | Every page |
| `RecordTable` | Search, sorting, the Add button, and Edit and Delete on each row (L1 to L6) | The three tables |
| `OrganizationForm`, `ContactForm`, `DealForm` | Add and edit a record in a dialog (A3). `DealForm` also loads `/api/stages`, for the usual probabilities (D2) | The record's table and page. `DealForm` is on the pipeline too |
| `FormDialog` | The dialog around a form, with each problem beside its field (A3) | Every form in a dialog |
| `RecordHeader`, `Details`, `LinkedRecords` | A record's name with Edit and Delete, its fields, and the records it's linked to | The three record pages |
| `ActivityForm` | Logs an activity on the page, and edits one in a dialog | A contact's and a deal's page |
| `RecordPicker` | A list you can search, to pick an organization or a contact. It loads that list when a form opens | `ContactForm`, `DealForm` |
| `Timeline` | Activities and stage changes, newest first, with edit, delete and done (T2 to T5) | A contact's and a deal's page |
| `DeleteDialog` | Asks first and says what will happen, using the counts from the record's own address (X1 to X4) | Everywhere something can be deleted |
| `DoneButton` | Marks a follow-up done, and back (T5) | Dashboard, `Timeline` |
| `StageLabel`, `LateBadge` | The stage's dot and name, and the "Late" badge | Deals, Pipeline, the three record pages, `DealForm` |
| `ContactStatusLabel` | A contact's status | Contacts, an organization's and a contact's page |
| `WebsiteLink` | A website, opened in a new tab (O2) | Organizations, an organization's page |
| `EmptyState` | What an empty screen says, with its Add button (A6) | The three tables, Pipeline |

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

The board has its own copy of the cards. It changes that first and the backend confirms afterwards, so a drag feels instant (P5). Saves are sent one at a time, in order, and after the last one the saved board replaces the copy.

```mermaid
sequenceDiagram
    actor User
    participant Board as PipelineBoard
    participant Query as Data layer
    participant API as Backend
    participant DB as SQLite

    User->>Board: Drops the card in Won
    Board->>Board: Card, probability and totals change at once
    Board->>Query: Saves the move
    Query->>API: POST /api/deals/{id}/move
    API->>API: Stage-change function applies D2 to D6
    Note over API: Probability 100%, close date today,<br/>main contact becomes a customer
    alt Saved
        API->>DB: Deal, contact, stage change and card positions, in one transaction
        API-->>Query: The saved deal
    else Not saved
        API-->>Query: Error, or no answer
        Query-->>User: Message saying what went wrong
    end
    Board->>Query: Asks for the saved board
    Query->>API: GET
    API-->>Query: JSON
    Query-->>Board: Confirmed figures, or the card back in its old place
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

### Light and dark mode

- Every color is a token in `index.css`, including those of the stages and the charts, and dark mode only gives the tokens other values. Components use the tokens. They don't contain colors of their own or styles for one mode.
- The choice is kept in the browser's local storage, not in the database, so each browser has its own. It's applied before the page is first drawn, which is why there's no flash (A10).

### Frontend libraries

The versions are in `package-lock.json`. Several are recent major versions that differ from most examples, such as TanStack Table 9, React Router 8 and Vitest 5, so check their current documentation.

| Job | Library |
|---|---|
| Pages and addresses | React Router |
| Loading and saving data | TanStack Query |
| Tables | TanStack Table |
| Pipeline drag and drop | `@hello-pangea/dnd` |
| Charts | Recharts |
| Forms and their checks | React Hook Form with Zod |
| Dialogs, menus and lists you can search | shadcn/ui |
| Short messages after a save | Sonner |
| Styling | Tailwind CSS, with the brand's colors and fonts as its theme |
| Icons | Lucide |
| Fonts | Fontsource packages |

`@hello-pangea/dnd` is made for boards like this one and supports React 19, but its last release was in February 2025. It works in this layout: by mouse and keyboard, with long columns, slow saves and React's strict mode. It needs three things: only the columns scroll, never the board; each column is a whole number of pixels wide, or the arrow keys can't move a card to another column; and the board keeps its own copy of the cards. If it stops working, the alternative is `@dnd-kit/react`, the active successor to `@dnd-kit/core`, though still before version 1.0.

### Data

Five tables. IDs are whole numbers, and every table has a `created_at` time. An ID is never used twice, so the address of a deleted record can't open a newer one.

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
- **Deleting** clears the links and deletes the activities in one transaction, so it happens completely or not at all. The database also enforces the links. In SQLite this has to be switched on for each connection, using the code in SQLAlchemy's documentation, because the shorter, common version has no effect here and gives no error. That's the only exception to "no raw SQL".

### Business rules in the backend

- One function changes a deal's stage. It applies D2 to D6, writes the stage change and updates the positions, all in one transaction. The pipeline and the deal form both use it.
- One function gives today's date, so tests can set it. The backend decides which deals are late and which follow-ups are overdue.
- The stages, their order and their usual probabilities are defined in `choices.py`. The frontend loads the probabilities, and has its own list of the stages in `lib/stages.ts`. Their colors are tokens in `index.css`.
- The board and the deal form have to show what a new stage does before it's saved (D2, P5). They share one function for that, `applyStage` in `lib/stages.ts`, which repeats D2 to D5 and D8. The backend's answer always replaces its result.
- Nothing on the dashboard is stored. Every figure is worked out from the records each time.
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

- Names are in `snake_case`. Money is in whole cents, in fields ending `_cents`. Dates look like `2026-12-28`, and times are UTC ending in `Z`.
- Stages, statuses and activity types are stored and sent as the words on screen, such as `Negotiation`.
- POST returns 201 and the record. PATCH takes only the fields that change, `null` empties an optional one, and it returns the record. DELETE returns 204.
- The fields of each request and response are in `schemas.py`, and the frontend's matching types, written by hand, are in `api/types.ts`. A field that can't be set, such as `is_late`, is refused.
- The lists return every record, and the browser does the searching, sorting and filtering.
- The pipeline uses the deals list. Its totals are worked out in the browser from the cards, which is how they change at once (P5). The dashboard's are worked out in the backend, and a test checks that the two agree (B10).
- When an edit changes a deal's stage, the rules set the probability and close date, unless the request includes its own.
- A deal from the API also has `expected_close_date`, which can only be read. The form and the board use it to show the date that comes back when a deal reopens (D5), before anything is saved.
- Every error is `{"message": "...", "fields": {"close_date": "..."}}`, in words that can be shown to the user. A broken rule returns 422, with the field's name when the problem is with a field. A record that doesn't exist returns 404.

### The database file

- It lives in `backend/data/accountable.db`, which Git ignores. `ACCOUNTABLE_DB` can point to another file, which is how the tests use their own.
- When the backend starts and finds no tables, it creates them and loads the sample data in one transaction, so an interrupted first start leaves nothing behind. `npm run clear` empties the tables but keeps them, so a cleared database is never refilled.
- `npm run seed` rebuilds the tables as well as the data. It's also the only way to pick up a change to the tables, because there are no migrations. That has to change before anyone relies on Accountable for real data.

### Tests

`npm test` runs the type check, the tests of the coding agent's hooks and then these three, and stops at the first that fails. No test can use the real database.

| Tests | Where | What they cover |
|---|---|---|
| Frontend, Vitest | Beside the file they test, such as `board.test.ts` | The pipeline's totals and moves, what a new stage does, the display of money and dates, the form checks, the wording, and `RecordTable`, `DealForm` and `Timeline` |
| Backend, pytest | `backend/tests/` | Every numbered rule under Deals, Deleting and Dashboard, every rule under Fields, timelines and follow-ups, the API, the database, and S1 to S5 for the sample data |
| End to end, Playwright | `e2e/` | Each section in Chrome, restarts, `seed` and `clear`, empty screens, the backend being unreachable, 1,000 contacts, and dark mode and that it's remembered (A10) |

- An automated test checks that text in dark mode has the contrast that Colors asks for.
- Each backend test has its own temporary database and a fixed date. The dashboard and the sample data are also tested on nine awkward dates, such as February 29 and December 31.
- The end-to-end tests start the app themselves, on ports and a database of their own. Each test starts from fresh sample data or an empty database, and fails if the browser's console shows an error or a warning it didn't expect.
