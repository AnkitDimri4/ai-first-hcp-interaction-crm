import {
  calendarLink,
  doctorId,
  formatDate,
  formatTime,
  getDoctors,
  getFollowUp,
  getPlan,
  mentionsSideEffect,
  reportText,
  spreadsheetLink,
} from "./helpers";

beforeEach(() => {
  jest.useFakeTimers("modern").setSystemTime(new Date(2027, 0, 15, 10)); // 15 January, 10 AM
});

test("dates and times are easy to read, and other text stays as it is", () => {
  expect(formatDate("2027-01-04")).toBe("4 Jan 2027");
  expect(formatDate("next week")).toBe("next week");
  expect(formatDate(null)).toBe("");
  expect(formatTime("15:00")).toMatch(/^3:00.pm$/);
  expect(formatTime("morning")).toBe("morning");
});

test.each([
  ["Dr Smith", "smith"],
  ["dr. smith", "smith"],
  ["Prof. Anne-Marie  Rao", "anne-marie-rao"],
  ["Drew Barry", "drew-barry"],
  [null, ""],
])("%s has the doctor id %p", (hcp_name, id) => {
  expect(doctorId({ hcp_name })).toBe(id);
});

test.each([
  ["2027-01-05", "overdue", "10 days overdue"],
  ["2027-01-14", "overdue", "1 day overdue"],
  ["2027-01-15", "soon", "Due today"],
  ["2027-01-16", "soon", "Due tomorrow"],
  ["2027-01-22", "soon", "Due in 7 days"],
  ["2027-01-23", "later", "Due in 8 days"],
])("a follow-up on %s is %s", (follow_up_date, state, text) => {
  const visit = { date: "2027-01-02", follow_up_date };
  expect(getFollowUp(visit, [visit])).toMatchObject({ state, text });
});

test("a follow-up is done after a later interaction with the same doctor", () => {
  const visit = { date: "2027-01-02", follow_up_date: "2027-01-05" };
  const sameDay = { date: "2027-01-02" };
  const later = { date: "2027-01-06" };

  expect(getFollowUp(visit, [sameDay, visit]).state).toBe("overdue");
  expect(getFollowUp(visit, [later, visit]).state).toBe("done");
  expect(getFollowUp({ date: "2027-01-02", follow_up_date: "next week" }, [])).toBeNull();
});

test("the plan starts with side effects, then with the longest wait", () => {
  const doctors = getDoctors([
    { id: 7, hcp_name: "Dr Today", date: "2027-01-12", follow_up_date: "2027-01-15" },
    { id: 6, hcp_name: "Dr Later", date: "2027-01-11", follow_up_date: "2027-02-20" },
    { id: 5, hcp_name: "Dr Soon", date: "2027-01-10", follow_up_date: "2027-01-18" },
    { id: 4, hcp_name: "Dr Safety", date: "2027-01-09", topics_discussed: "A patient had a rash" },
    { id: 3, hcp_name: "Dr Overdue", date: "2027-01-08", follow_up_date: "2027-01-10" },
    { id: 2, hcp_name: "Dr Recent", date: "2027-01-07" },
    { id: 1, hcp_name: "Dr Quiet", date: "2026-12-01" },
  ]);
  const names = (list) => list.map((doctor) => doctor.name);
  const plan = getPlan(doctors);

  expect(names(plan.now)).toEqual(["Dr Safety", "Dr Overdue", "Dr Today"]);
  expect(names(plan.soon)).toEqual(["Dr Soon"]);
  expect(names(plan.quiet)).toEqual(["Dr Quiet"]);
});

test.each([
  ["Two patients felt sick after Product X", true],
  ["Asked about side effects", true],
  ["One patient was hospitalised", true],
  ["No side effects so far", false],
  ["No side effects, but one patient had a rash", true],
  ["Price of Product X", false],
])("side effect in %p: %p", (topics_discussed, expected) => {
  expect(mentionsSideEffect({ topics_discussed })).toBe(expected);
});

test("the calendar file has the day, the doctor and the next step", () => {
  const link = calendarLink({
    id: 3,
    hcp_name: "Dr Smith",
    follow_up_date: "2027-03-25",
    follow_up_actions: "Bring the price list, and the leaflets",
  });
  const lines = decodeURIComponent(link).split("\r\n");

  expect(lines).toContain("DTSTART;VALUE=DATE:20270325");
  expect(lines).toContain("SUMMARY:Follow up with Dr Smith");
  expect(lines).toContain("DESCRIPTION:Bring the price list\\, and the leaflets");
});

test("the spreadsheet keeps commas and quotes, and never runs a text as a formula", () => {
  const link = spreadsheetLink([
    {
      id: 3,
      hcp_name: "Dr Smith",
      topics_discussed: 'Store at 25 °C, "never" frozen',
      key_outcomes: "=1+1",
      materials_shared: ["PDF", "price list"],
      follow_up_date: null,
    },
  ]);
  const [names, row] = decodeURIComponent(link).split("\r\n");

  expect(names).toMatch(/,\ufeff"Number","Doctor","Type","Date"/);
  expect(row).toBe('"3","Dr Smith","","","","","Store at 25 °C, ""never"" frozen","\'=1+1","PDF, price list","","",""');
});

test("the report leaves out what was not recorded", () => {
  const text = reportText("2027-01-14", [
    {
      hcp_name: "Dr Smith",
      interaction_type: "Meeting",
      topics_discussed: "Product X",
      materials_shared: ["brochures", "price list"],
      attendees: ["John"],
      sentiment: "Positive",
      follow_up_actions: "Send the study",
      follow_up_date: "2027-01-20",
    },
    { hcp_name: "Dr Rao", interaction_type: "Call" },
  ]);

  expect(text).toBe(
    `Daily call report, Thursday, 14 January 2027

1 meeting, 1 call

1. Dr Smith, Meeting
   Also present: John
   Topics: Product X
   Response: Positive
   Shared: brochures, price list
   Next: Send the study (20 Jan 2027)

2. Dr Rao, Call
   Response: Not recorded`
  );
});
