const DAY = 24 * 60 * 60 * 1000;

/* ---------- Dates and text ---------- */

// "2026-12-31" as a local date. The assistant can also save other text, which gives null
export function toDate(text) {
  const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text || "");
  return parts ? new Date(parts[1], parts[2] - 1, parts[3]) : null;
}

export function formatDate(text, options = { day: "numeric", month: "short", year: "numeric" }) {
  const date = toDate(text);
  return date ? date.toLocaleDateString("en-IN", options) : text || "";
}

export const longDate = (text) =>
  formatDate(text, { weekday: "long", day: "numeric", month: "long", year: "numeric" });

export function formatTime(text) {
  const parts = /^(\d{1,2}):(\d{2})/.exec(text || "");
  if (!parts) return text || "";

  const time = new Date(2000, 0, 1, parts[1], parts[2]);
  // Chrome writes "am", Safari "AM"
  return time.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }).toLowerCase();
}

// Today as "2026-12-31", like the server saves dates. today(-1) is yesterday
export function today(days = 0) {
  const now = new Date();
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
}

// Today is 0 and yesterday is -1. Without a real date it is null
export function daysUntil(text) {
  const date = toDate(text);
  return date && Math.round((date - toDate(today())) / DAY);
}

// "1 day", "3 days"
export const count = (number, word) => `${number} ${word}${number === 1 ? "" : "s"}`;

const unique = (values) => [...new Set(values)];

/* ---------- Interactions ---------- */

// "Dr. Smith" and "dr smith" are the same doctor. Also used in the address of the doctor's page
export const doctorId = ({ hcp_name }) =>
  (hcp_name || "")
    .toLowerCase()
    .replace(/^(dr|doctor|prof|professor)\b\.?/, "")
    .trim()
    .replace(/\s+/g, "-");

// A follow-up stays open until a later interaction with the same doctor is saved.
// `own` has all interactions with this doctor
export function getFollowUp(interaction, own) {
  const days = daysUntil(interaction.follow_up_date);
  if (days === null) return null;

  if (own.some((other) => other.date > interaction.date)) return { days, state: "done", text: "Done" };
  if (days < 0) return { days, state: "overdue", text: `${count(-days, "day")} overdue` };
  if (days === 0) return { days, state: "soon", text: "Due today" };
  if (days === 1) return { days, state: "soon", text: "Due tomorrow" };
  return { days, state: days <= 7 ? "soon" : "later", text: `Due in ${days} days` };
}

const SIDE_EFFECT =
  /\b(side effects?|adverse|felt (sick|ill|dizzy)|nausea|vomit\w*|rash|allerg\w+|hospitali[sz]ed|overdose)\b/i;
const NO_SIDE_EFFECT = /\b(no|without)( any)? (side effects?|adverse \w+)/gi;

// Companies must hear about side effects quickly, so the page points them out
export function mentionsSideEffect(interaction) {
  const text = `${interaction.topics_discussed || ""} ${interaction.key_outcomes || ""}`;
  return SIDE_EFFECT.test(text.replace(NO_SIDE_EFFECT, ""));
}

// A link that downloads the follow-up as an all-day event for any calendar app
export function calendarLink(interaction) {
  const day = interaction.follow_up_date.replace(/-/g, "");
  const now = new Date().toISOString().replace(/[-:]|\.\d+/g, "");
  const escape = (text) => (text || "").replace(/[\\;,]/g, "\\$&").replace(/\n/g, "\\n");

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//HCP Interaction CRM//EN",
    "BEGIN:VEVENT",
    `UID:interaction-${interaction.id}-${day}@hcp-crm`,
    `DTSTAMP:${now}`,
    `DTSTART;VALUE=DATE:${day}`,
    `SUMMARY:${escape(`Follow up with ${interaction.hcp_name}`)}`,
    `DESCRIPTION:${escape(interaction.follow_up_actions)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  return `data:text/calendar;charset=utf-8,${encodeURIComponent(lines.join("\r\n"))}`;
}

const COLUMNS = {
  Number: "id",
  Doctor: "hcp_name",
  Type: "interaction_type",
  Date: "date",
  Time: "time",
  Response: "sentiment",
  Topics: "topics_discussed",
  Outcomes: "key_outcomes",
  "Materials shared": "materials_shared",
  "Also present": "attendees",
  "Follow-up date": "follow_up_date",
  "Follow-up actions": "follow_up_actions",
};

// A link that downloads the interactions as a table for Excel or Google Sheets
export function spreadsheetLink(items) {
  const cell = (value) => {
    const text = [value ?? ""].flat().join(", ");
    // A spreadsheet would run a text that starts like this as a formula. The ' in front stops that
    const isFormula = /^[=+\-@\t\r]/.test(text);
    return `"${isFormula ? "'" : ""}${text.replace(/"/g, '""')}"`;
  };

  const rows = [Object.keys(COLUMNS), ...items.map((item) => Object.values(COLUMNS).map((field) => item[field]))];
  const table = rows.map((row) => row.map(cell).join(",")).join("\r\n");

  // Without \ufeff at the start, Excel shows "25 °C" wrong
  return `data:text/csv;charset=utf-8,${encodeURIComponent(`\ufeff${table}`)}`;
}

/* ---------- Doctors ---------- */

// One entry per doctor, by name. `items` must be sorted from newest to oldest
export function getDoctors(items) {
  const byDoctor = new Map();

  items.forEach((item) => {
    const id = doctorId(item);
    if (id) byDoctor.set(id, [...(byDoctor.get(id) || []), item]);
  });

  return [...byDoctor]
    .map(([id, own]) => {
      const latest = own[0];
      const followUps = own
        .map((item) => ({ ...getFollowUp(item, own), item }))
        .filter(({ state }) => state && state !== "done")
        .sort((a, b) => a.days - b.days);

      return {
        id,
        name: latest.hcp_name,
        items: own,
        latest,
        followUp: followUps[0] || null, // the one that is due first
        daysSince: -daysUntil(latest.date),
        hasSideEffect: own.some((item) => item.date === latest.date && mentionsSideEffect(item)),
        materials: unique(own.flatMap((item) => item.materials_shared || [])),
        people: unique(own.flatMap((item) => item.attendees || [])),
      };
    })
    .sort((a, b) => a.id.localeCompare(b.id));
}

// The follow-up of every interaction, by the interaction's number
export function getFollowUps(doctors) {
  return Object.fromEntries(
    doctors.flatMap((doctor) => doctor.items.map((item) => [item.id, getFollowUp(item, doctor.items)]))
  );
}

// Who needs the rep, the most urgent first
export function getPlan(doctors) {
  const days = (doctor) => (doctor.followUp ? doctor.followUp.days : Infinity);
  const isNow = (doctor) => doctor.hasSideEffect || days(doctor) <= 0;

  return {
    now: doctors.filter(isNow).sort((a, b) => b.hasSideEffect - a.hasSideEffect || days(a) - days(b)),
    soon: doctors.filter((d) => days(d) > 0 && days(d) <= 7).sort((a, b) => days(a) - days(b)),
    quiet: doctors
      .filter((d) => !d.followUp && !isNow(d) && d.daysSince >= 30)
      .sort((a, b) => b.daysSince - a.daysSince),
  };
}

/* ---------- Daily call report ---------- */

// "1 meeting, 2 calls"
export function countTypes(items) {
  return unique(items.map((item) => item.interaction_type || "Interaction"))
    .map((type) => count(items.filter((item) => (item.interaction_type || "Interaction") === type).length, type.toLowerCase()))
    .join(", ");
}

// The report as plain text, to paste into an email or a chat
export function reportText(date, items) {
  const calls = items.map((item, index) => {
    const next = [item.follow_up_actions, item.follow_up_date && `(${formatDate(item.follow_up_date)})`];

    return [
      `${index + 1}. ${item.hcp_name}, ${[item.interaction_type, formatTime(item.time)].filter(Boolean).join(", ")}`,
      item.attendees?.length > 0 && `Also present: ${item.attendees.join(", ")}`,
      item.topics_discussed && `Topics: ${item.topics_discussed}`,
      `Response: ${[item.sentiment, item.key_outcomes].filter(Boolean).join(". ") || "Not recorded"}`,
      item.materials_shared?.length > 0 && `Shared: ${item.materials_shared.join(", ")}`,
      next.some(Boolean) && `Next: ${next.filter(Boolean).join(" ")}`,
      mentionsSideEffect(item) && "Check: a side effect may have been mentioned",
    ]
      .filter(Boolean)
      .join("\n   ");
  });

  return [`Daily call report, ${longDate(date)}`, countTypes(items), ...calls].join("\n\n");
}
