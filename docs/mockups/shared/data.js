// Invented data and helpers shared by the three mockups.
// Every figure on screen is worked out from these records, using the definitions in docs/spec.md.
const TODAY = "2026-12-28";

const STAGES = [
  { name: "New", color: "#06D6A0", usual: 10 },
  { name: "Qualified", color: "#FFC145", usual: 25 },
  { name: "Proposal", color: "#F78C6B", usual: 50 },
  { name: "Negotiation", color: "#118AB2", usual: 75 },
  { name: "Won", color: "#073B4C", usual: 100 },
  { name: "Lost", color: "#CDD8DB", usual: 0 },
];
const OPEN = ["New", "Qualified", "Proposal", "Negotiation"];

// Name, organization, value, close date, and a probability set by hand if there is one.
// Lost deals have the last open stage instead.
const DEALS_BY_STAGE = {
  New: [
    ["Wi-Fi for three campuses", "Larkspur Schools", 64000, "2027-04-09"],
    ["Phone system replacement", "Meridian Legal", 18500, "2027-03-12"],
    ["Booking kiosks", "Oakhurst Fitness", 12400, "2027-03-26"],
    ["Stockroom scanners", "Summit Outfitters", 9800, "2027-02-26"],
    ["Security cameras", "Quarry Road Brewing", 7250, "2027-03-05"],
  ],
  Qualified: [
    ["Site office setup", "Pinecrest Homes", 21300, "2026-12-18"],
    ["Guest Wi-Fi upgrade", "Brightwater Hotels", 52000, "2027-03-19"],
    ["Tablets for drivers", "Juniper Freight", 38600, "2027-02-19"],
    ["Backup and recovery", "Northgate Dental", 14900, "2027-02-05"],
    ["Network check", "Tidewater Marine", 6400, "2027-01-29"],
  ],
  Proposal: [
    ["Barn sensors", "Fieldstone Farms", 27750, "2026-12-22"],
    ["Workshop network", "Kestrel Robotics", 88500, "2027-02-12", 60],
    ["Support contract renewal", "Harbor Foods", 46000, "2027-01-22"],
    ["Reception screens", "Northgate Dental", 8900, "2027-01-15"],
  ],
  Negotiation: [
    ["Dock cameras", "Tidewater Marine", 19600, "2027-01-06"],
    ["Checkouts for nine stores", "Summit Outfitters", 72400, "2026-12-11"],
    ["Managed IT, two years", "Copperline Electric", 96000, "2027-01-08"],
    ["Design studio servers", "Alder and Finch", 33200, "2027-01-20", 80],
  ],
  Won: [
    ["Robot cell cabling", "Kestrel Robotics", 48300, "2026-12-17"],
    ["Driver phones", "Juniper Freight", 26900, "2026-12-10"],
    ["Showroom network", "Pinecrest Homes", 34600, "2026-12-03"],
    ["Support contract", "Northgate Dental", 28800, "2026-11-19"],
    ["Warehouse Wi-Fi", "Harbor Foods", 39700, "2026-11-05"],
    ["Security review", "Meridian Legal", 11900, "2026-10-22"],
    ["Front desk tablets", "Brightwater Hotels", 44600, "2026-10-08"],
    ["Phone system", "Tidewater Marine", 17400, "2026-09-24"],
    ["Weather stations", "Fieldstone Farms", 22900, "2026-09-10"],
    ["Test bench network", "Kestrel Robotics", 29800, "2026-08-27"],
    ["Email migration", "Brightwater Hotels", 15200, "2026-08-19"],
    ["Cold store sensors", "Harbor Foods", 36500, "2026-08-06"],
    ["Door access", "Oakhurst Fitness", 27600, "2026-07-09"],
    ["Firewall upgrade", "Copperline Electric", 12300, "2026-06-25"],
    ["Classroom screens", "Larkspur Schools", 58200, "2026-06-18"],
    ["Backup and recovery", "Alder and Finch", 13700, "2026-05-29"],
    ["Stock system", "Summit Outfitters", 42000, "2026-05-08"],
    ["Depot Wi-Fi", "Juniper Freight", 31400, "2026-04-16"],
    ["Laptop refresh", "Pinecrest Homes", 18900, "2026-03-27"],
    ["Practice network", "Northgate Dental", 24500, "2026-03-11"],
    ["Website hosting", "Quarry Road Brewing", 9600, "2026-02-20"],
    ["Office move cabling", "Meridian Legal", 16800, "2026-01-14"],
  ],
  Lost: [
    ["Cloud phone trial", "Oakhurst Fitness", 11200, "2026-12-14", "Qualified"],
    ["Van tracking", "Fieldstone Farms", 19500, "2026-11-12", "Proposal"],
    ["Taproom tills", "Quarry Road Brewing", 23800, "2026-10-15", "Negotiation"],
    ["Pupil lockers", "Larkspur Schools", 34000, "2026-09-03", "Proposal"],
    ["Rendering servers", "Alder and Finch", 41500, "2026-07-22", "New"],
  ],
};

// Type, what happened, the contact or deal it's for, follow-up date.
const FOLLOW_UPS = [
  ["call", "Went through the contract. Priya wants the response times in writing.", "Managed IT, two years", "2026-12-21"],
  ["email", "Sent the revised quote. Check that Walt has it.", "Barn sensors", "2026-12-23"],
  ["note", "Bea asked to see a kiosk working before deciding.", "Bea Lindqvist", "2026-12-24"],
  ["call", "Maya is choosing between one year and two. Call back for the answer.", "Support contract renewal", "2026-12-28"],
  ["email", "Sent questions about the floor plan. Call if there's no reply.", "Yuki Tanaka", "2026-12-28"],
  ["call", "Greta is booking the installers. Confirm the date.", "Dock cameras", "2026-12-30"],
  ["note", "Screens are in stock until the middle of January.", "Reception screens", "2027-01-04"],
  ["email", "Rosa will have the budget after the governors meet.", "Rosa Delgado", "2027-01-05"],
  ["call", "Ines asked for one server fewer. Send new prices.", "Design studio servers", "2027-01-07"],
  ["call", "Dana is trying two tablets in the vans first.", "Tablets for drivers", "2027-01-11"],
];

// Type, text, the contact or deal it's for, when.
const RECENT = [
  ["move", "Moved from Proposal to Negotiation", "Dock cameras", "Today, 9:40 AM"],
  ["call", "Greta is booking the installers. Confirm the date.", "Dock cameras", "Today, 9:32 AM"],
  ["email", "Sent questions about the floor plan. Call if there's no reply.", "Yuki Tanaka", "Dec 24, 2026"],
  ["call", "Maya is choosing between one year and two. Call back for the answer.", "Support contract renewal", "Dec 23, 2026"],
  ["move", "Moved from New to Qualified", "Tablets for drivers", "Dec 22, 2026"],
  ["call", "Dana is trying two tablets in the vans first.", "Tablets for drivers", "Dec 22, 2026"],
  ["email", "Sent the revised quote. Check that Walt has it.", "Barn sensors", "Dec 18, 2026"],
  ["move", "Moved from Negotiation to Won", "Robot cell cabling", "Dec 17, 2026"],
  ["note", "Bea asked to see a kiosk working before deciding.", "Bea Lindqvist", "Dec 17, 2026"],
  ["move", "Moved from Qualified to Lost", "Cloud phone trial", "Dec 14, 2026"],
];

/* Records and figures */
const DEALS = STAGES.flatMap(({ name: stage, usual }) =>
  DEALS_BY_STAGE[stage].map(([name, org, value, date, extra]) => ({
    name, org, value, date, stage,
    probability: typeof extra === "number" ? extra : usual,
    lastOpen: stage === "Lost" ? extra : stage,
    late: OPEN.includes(stage) && date < TODAY,
  })));

const sum = (list, f) => list.reduce((total, x) => total + f(x), 0);
const inStage = (stage) => DEALS.filter((d) => d.stage === stage);
const expected = (deals) => sum(deals, (d) => d.value * d.probability) / 100;
const total = (deals) => sum(deals, (d) => d.value);
const openDeals = DEALS.filter((d) => OPEN.includes(d.stage));

const MONTHS = Array.from({ length: 12 }, (_, i) => {
  const key = `2026-${String(i + 1).padStart(2, "0")}`;
  const won = inStage("Won").filter((d) => d.date.startsWith(key));
  return { label: new Date(`${key}-15`).toLocaleDateString("en-US", { month: "short" }), revenue: total(won), count: won.length };
});
const thisMonth = MONTHS[11], lastMonth = MONTHS[10];

const FUNNEL = [...OPEN, "Won"].map((name, i) => ({
  name, color: STAGES[i].color,
  value: total(DEALS.filter((d) => d.stage === "Won" || OPEN.indexOf(d.lastOpen) >= i)),
}));

const daysLate = (date) => Math.round((new Date(TODAY) - new Date(date)) / 864e5);
const ATTENTION = (() => {
  const followUps = FOLLOW_UPS.map(([type, text, about, date]) => ({ type, text, about, date }));
  const late = DEALS.filter((d) => d.late).map((d) => ({ type: "late", text: d.name, about: d.org, value: d.value, date: d.date }));
  const byDate = (a, b) => a.date.localeCompare(b.date);
  return {
    overdue: [...followUps.filter((f) => f.date < TODAY), ...late].sort(byDate),
    today: followUps.filter((f) => f.date === TODAY),
    coming: followUps.filter((f) => f.date > TODAY).sort(byDate),
  };
})();
const OPENING_LINE = (() => {
  const overdue = ATTENTION.overdue.filter((x) => x.type !== "late").length;
  return `${ATTENTION.today.length} follow-ups are due today, ${overdue} are overdue and ${ATTENTION.overdue.length - overdue} deals are late.`;
})();

/* Words and numbers */
const money = (v) => "$" + Math.round(v).toLocaleString("en-US");
const short = (v) => v >= 1e6 ? `$${(v / 1e6).toFixed(2)}M` : `$${Math.round(v / 1000)}K`;
const longDate = (d) => new Date(d + "T12:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
const lateBy = (x) => `${daysLate(x.date)} days ${x.type === "late" ? "late" : "overdue"}`;
const TYPE_NAME = { call: "Call", email: "Email", note: "Note", move: "Stage change", late: "Late deal" };

/* Small parts */
const icon = (name) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;
const doneButton = (text) => `<button class="done" aria-pressed="false" aria-label="Mark done: ${text}">${icon("check")}</button>`;
const stageDot = (stage) => `<i class="dot" style="background:${STAGES.find((s) => s.name === stage).color}"></i>`;
const tint = (color, percent = 28) => `color-mix(in srgb, ${color} ${percent}%, white)`;

/* Charts, drawn to fit the element they go in */
function lineChart(el, { height = 210, every = 1, left = 46 } = {}) {
  const w = el.clientWidth, h = height, r = 14, t = 26, b = 26, top = 120000;
  const x = (i) => left + ((w - left - r) * i) / 11, y = (v) => h - b - ((h - t - b) * v) / top;
  const pts = MONTHS.map((m, i) => `${x(i)},${y(m.revenue)}`).join(" ");
  const step = x(1) - x(0);
  el.innerHTML = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Revenue won each month this year">
    ${[0, 40000, 80000, 120000].map((v) => `<line x1="${left}" x2="${w - r}" y1="${y(v)}" y2="${y(v)}" stroke="var(--grid)"/><text x="${left - 8}" y="${y(v) + 4}" text-anchor="end">${v ? short(v) : "$0"}</text>`).join("")}
    <polygon points="${x(0)},${y(0)} ${pts} ${x(11)},${y(0)}" fill="#CDF7EC"/>
    <polyline points="${pts}" fill="none" stroke="var(--green-ink)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
    <circle cx="${x(11)}" cy="${y(thisMonth.revenue)}" r="5" fill="var(--green-ink)" stroke="#fff" stroke-width="2"/>
    <text class="strong" x="${x(11) + 4}" y="${y(thisMonth.revenue) - 12}" text-anchor="end">${short(thisMonth.revenue)}</text>
    ${MONTHS.map((m, i) => `${(11 - i) % every ? "" : `<text x="${x(i)}" y="${h - 6}" text-anchor="middle">${m.label}</text>`}<rect class="hit" x="${x(i) - step / 2}" y="${t}" width="${step}" height="${h - t - b}" data-tip="${m.label} 2026: ${money(m.revenue)}"/>`).join("")}
  </svg>`;
}

function barChart(el, { height = 190, every = 1 } = {}) {
  const w = el.clientWidth, h = height, t = 20, b = 26, max = Math.max(...MONTHS.map((m) => m.count));
  const step = w / 12, bw = Math.min(step * 0.62, 34), y = (v) => h - b - ((h - t - b) * v) / max;
  el.innerHTML = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Deals won each month this year">
    ${Array.from({ length: max + 1 }, (_, v) => `<line x1="0" x2="${w}" y1="${y(v)}" y2="${y(v)}" stroke="var(--grid)"/>`).join("")}
    ${MONTHS.map((m, i) => { const x = step * i + (step - bw) / 2; return `
      <path d="M${x},${y(0)} V${y(m.count) + 4} q0,-4 4,-4 h${bw - 8} q4,0 4,4 V${y(0)} z" fill="var(--green)"/>
      <text class="strong" x="${x + bw / 2}" y="${y(m.count) - 6}" text-anchor="middle">${m.count}</text>
      ${(11 - i) % every ? "" : `<text x="${x + bw / 2}" y="${h - 6}" text-anchor="middle">${m.label}</text>`}
      <rect class="hit" x="${step * i}" y="0" width="${step}" height="${h - b}" data-tip="${m.label} 2026: ${m.count} won"/>`; }).join("")}
  </svg>`;
}

/* Switching screens, tooltips and the done button. `draw` redraws the charts at the current size. */
function start(draw) {
  const tip = document.body.appendChild(Object.assign(document.createElement("div"), { id: "tip" }));
  const show = () => {
    const screen = location.hash === "#pipeline" ? "pipeline" : "dashboard";
    document.body.dataset.screen = screen;
    document.querySelectorAll("nav a").forEach((a) => a.getAttribute("href") === `#${screen}` ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
    window.scrollTo(0, 0);
    if (screen === "dashboard") draw();
  };
  addEventListener("hashchange", show);
  addEventListener("resize", show);
  addEventListener("mousemove", (e) => {
    const hit = e.target.closest?.("[data-tip]");
    tip.classList.toggle("on", !!hit);
    if (!hit) return;
    tip.textContent = hit.dataset.tip;
    tip.style.left = Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8) + "px";
    tip.style.top = e.clientY - 36 + "px";
  });
  addEventListener("click", (e) => {
    const done = e.target.closest(".done");
    if (done) done.setAttribute("aria-pressed", done.getAttribute("aria-pressed") !== "true");
    if (e.target.closest('a[href="#"]')) e.preventDefault();
  });
  show();
}
const NAV = ["Dashboard", "Organizations", "Contacts", "Deals", "Pipeline"].map((name) => {
  const key = name.toLowerCase(), ready = key === "dashboard" || key === "pipeline";
  return `<a href="#${ready ? key : ""}">${icon(key)}<span>${name}</span></a>`;
}).join("");
