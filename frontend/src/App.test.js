import { act, fireEvent, render, screen, waitForElementToBeRemoved, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axios from "axios";
import { Provider } from "react-redux";
import { BrowserRouter } from "react-router";
import App from "./App";
import { createStore } from "./redux/store";
import { PUBLIC_PAGES } from "./usePageHead";

jest.mock("axios", () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn(), put: jest.fn() } }));

const SMITH = {
  id: 1,
  hcp_name: "Dr Smith",
  interaction_type: "Meeting",
  date: "2027-01-10",
  time: "15:00",
  attendees: [],
  topics_discussed: "Product X",
  materials_shared: ["brochures"],
  sentiment: "Positive",
  follow_up_date: "2027-01-12",
  key_outcomes: "",
  follow_up_actions: "Send the study",
  ai_suggested_followups: [],
};

const RAO = {
  ...SMITH,
  id: 2,
  hcp_name: "Dr Rao",
  interaction_type: "Call",
  date: "2027-01-14",
  topics_discussed: "Price of OncoBoost",
  materials_shared: ["price list"],
  sentiment: "Negative",
  follow_up_date: "2027-01-18",
  follow_up_actions: "Come back with a better price",
};

const JONES = { ...SMITH, id: 3, hcp_name: "Dr Jones", date: "2027-01-15", materials_shared: [], follow_up_date: null };

/* ---------- A small stand-in for the server ---------- */

let database;

function save(row) {
  database = [...database.filter(({ id }) => id !== row.id), row];
  return { data: row };
}

// What the server does with the next message: save a row (or nothing) and answer
function nextAnswer(reply, row) {
  axios.post.mockImplementationOnce(async () => {
    if (row) save(row);
    const { id, ...fields } = row || {};
    return { data: { reply, fields } };
  });
}

function renderAt(address) {
  window.history.pushState(null, "", address);
  render(
    <Provider store={createStore()}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </Provider>
  );
}

async function openPage(address, rows) {
  database = rows;
  axios.get.mockImplementation(async () => ({ data: database }));
  axios.put.mockImplementation(async (url, row) => save(row));

  renderAt(address);
  await waitForElementToBeRemoved(() => screen.queryByText(/Waking up the free server/));
}

/* ---------- What a user does ---------- */

const messageBox = () => screen.getByRole("textbox", { name: "Message to the assistant" });
const clickButton = (name) => userEvent.click(screen.getByRole("button", { name }));
const record = (id) => screen.findByRole("article", { name: `Interaction #${id}` });

function send(text) {
  fireEvent.change(messageBox(), { target: { value: text } });
  clickButton("Send");
}

// Every test runs on 15 January 2027 at 2 AM. In India, that is still 14 January in UTC.
// Only the date is fixed: with Jest's fake timers, one failed test makes the next ones fail too
beforeAll(() => {
  const RealDate = Date;

  global.Date = class extends RealDate {
    constructor(...parts) {
      super(...(parts.length > 0 ? parts : [2027, 0, 15, 2]));
    }
  };
});

describe("the assistant", () => {
  test("opens what the server saved, with the new values marked", async () => {
    await openPage("/", [SMITH]);
    nextAnswer("✅ Interaction #2 logged: Dr Rao", RAO);
    send("I called Dr Rao about the price");

    const page = within(await record(2));
    expect(page.getByText("Dr Rao", { selector: "mark" })).toBeInTheDocument();
    expect(page.getByText("price list", { selector: "mark" })).toBeInTheDocument();
    expect(screen.getByText("✅ Interaction #2 logged: Dr Rao")).toBeInTheDocument();

    clickButton("Looks right");
    expect(page.queryByText("Dr Rao", { selector: "mark" })).not.toBeInTheDocument();
  });

  test("a new record shows nothing of the one before", async () => {
    await openPage("/interactions/1", [SMITH]);
    nextAnswer("✅ Interaction #3 logged: Dr Jones", JONES);
    send("I met Dr Jones");

    const page = within(await record(3));
    expect(page.queryByText("brochures")).not.toBeInTheDocument();
    expect(page.queryByText("Tuesday, 12 January 2027")).not.toBeInTheDocument();
  });

  test("opens nothing when nothing was saved", async () => {
    await openPage("/", [SMITH]);
    nextAnswer("Which doctor?\n\nℹ️ Nothing was saved or changed.");
    send("I met someone today");

    expect(await screen.findByText(/Nothing was saved/)).toBeInTheDocument();
    expect(screen.queryByText(/logged|Open interaction/)).not.toBeInTheDocument();
    expect(window.location.pathname).toBe("/");
  });

  test("goes by the database, not by the answer", async () => {
    await openPage("/", [SMITH]);
    axios.post.mockResolvedValueOnce({ data: { reply: "Saved!", fields: { hcp_name: "Dr Rao" } } });
    send("I called Dr Rao");

    expect(await screen.findByText("Saved!")).toBeInTheDocument();
    expect(screen.queryByText(/Open interaction/)).not.toBeInTheDocument();
  });

  test("gives the text back when the request fails", async () => {
    await openPage("/", [SMITH]);
    axios.post.mockRejectedValueOnce(new Error("no connection"));
    send("I met Dr Rao");

    expect(await screen.findByText(/did not confirm that anything was saved/)).toBeInTheDocument();
    expect(messageBox()).toHaveValue("I met Dr Rao");
  });

  test("a second click while waiting does not save twice", async () => {
    await openPage("/", [SMITH]);
    let finish;
    axios.post.mockReturnValueOnce(new Promise((resolve) => (finish = resolve)));
    send("I met Dr Rao");
    send("I met Dr Rao");
    fireEvent.keyDown(messageBox(), { key: "Enter" });

    expect(axios.post).toHaveBeenCalledTimes(1);
    await act(async () => finish({ data: { reply: "done", fields: {} } }));
    expect(screen.getByRole("button", { name: "Send" })).toBeEnabled();
  });

  test("a change goes to the open interaction, and only the next message", async () => {
    await openPage("/interactions/1", [SMITH, RAO]);
    clickButton("Change with the assistant");
    expect(messageBox()).toHaveFocus();

    nextAnswer("first");
    send("It was at 4 PM");
    await screen.findByText("first");
    nextAnswer("second");
    send("I met Dr Jones");
    await screen.findByText("second");

    expect(axios.post.mock.calls.map(([, { message }]) => message)).toEqual([
      "For interaction #1: It was at 4 PM",
      "I met Dr Jones",
    ]);
  });

  test("shows the old value next to the new one, and can undo the change", async () => {
    await openPage("/interactions/1", [SMITH]);
    nextAnswer("✅ Interaction #1 updated", { ...SMITH, sentiment: "Neutral", materials_shared: ["brochures", "PDF"] });
    send("It was neutral, and I also shared the PDF");

    const page = within(await record(1));
    expect(await page.findByText("Positive", { selector: "del" })).toBeInTheDocument();
    expect(page.getByText("Neutral", { selector: "mark" })).toBeInTheDocument();
    expect(page.getByText("PDF", { selector: "mark" })).toBeInTheDocument();
    expect(page.queryByText("brochures", { selector: "mark" })).not.toBeInTheDocument();

    clickButton("Undo");
    expect(await screen.findByText("You undid the change to interaction #1.")).toBeInTheDocument();
    expect(page.queryByText("Neutral")).not.toBeInTheDocument();
    expect(database).toEqual([SMITH]);
  });

  test("adds dictated words to the message", async () => {
    let microphone;
    window.webkitSpeechRecognition = function () {
      microphone = this;
      this.start = () => {};
    };

    await openPage("/", [SMITH]);
    fireEvent.change(messageBox(), { target: { value: "I met" } });
    clickButton("Dictate");
    act(() => microphone.onresult({ results: [[{ transcript: "Dr Rao today" }]] }));
    expect(messageBox()).toHaveValue("I met Dr Rao today");

    act(() => microphone.onerror({ error: "not-allowed" }));
    expect(screen.getByRole("alert")).toHaveTextContent("The microphone is blocked");
    delete window.webkitSpeechRecognition;
  });

  // Safari on the iPhone reports the error, but never that the dictation has ended
  test("stops listening and gives the reason when speech recognition is not allowed", async () => {
    let microphone;
    window.webkitSpeechRecognition = function () {
      microphone = this;
      this.start = () => {};
    };

    await openPage("/", [SMITH]);
    clickButton("Dictate");
    expect(screen.getByRole("button", { name: "Listening…" })).toBeInTheDocument();

    act(() => microphone.onerror({ error: "service-not-allowed" }));
    expect(screen.getByRole("button", { name: "Dictate" })).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Speech recognition is not allowed");
    delete window.webkitSpeechRecognition;
  });

  test("sends the visitor's own day with the message", async () => {
    await openPage("/", [SMITH]);
    nextAnswer("Saved.");
    send("I met Dr Smith today");
    await screen.findByText("Saved.");

    expect(axios.post.mock.calls[0][1]).toEqual({ message: "I met Dr Smith today", today: "2027-01-15" });
  });
});

describe("the pages", () => {
  test("Today says who to see first and why", async () => {
    await openPage("/", [SMITH, RAO]);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("One follow-up is overdue");
    expect(screen.getByRole("link", { name: "Prepare for Dr Smith" })).toHaveAttribute("href", "/doctors/smith");
    expect(screen.getByText("3 days overdue")).toBeInTheDocument();
    expect(screen.getByText("Come back with a better price")).toBeInTheDocument();

    clickButton("Log visit");
    expect(messageBox()).toHaveValue("I met Dr Smith today. ");
    clickButton("Move date");
    expect(messageBox()).toHaveValue("Move the follow-up to ");
    expect(screen.getByText("Changing interaction #1")).toBeInTheDocument();
  });

  test("Today puts a possible side effect first, and uses the assistant's idea as the next step", async () => {
    const safety = { ...JONES, key_outcomes: "One patient had a rash", follow_up_actions: "" };
    await openPage("/", [SMITH, { ...safety, ai_suggested_followups: ["Call the safety team"] }]);

    const isVisit = (item) => within(item).queryByRole("button", { name: "Log visit" });
    const visits = screen.getAllByRole("listitem").filter(isVisit);
    expect(visits[0]).toHaveTextContent("Dr Jones");
    expect(visits[0]).toHaveTextContent("Side effect mentioned");
    expect(visits[0]).toHaveTextContent("IdeaCall the safety team");
    expect(visits[1]).toHaveTextContent("Dr Smith");
  });

  test("the last 7 days link to the reports", async () => {
    await openPage("/", [SMITH, RAO]);

    const day = screen.getByRole("link", { name: "Thursday, 14 January 2027, 1 interaction" });
    expect(day).toHaveAttribute("href", "/report/2027-01-14");
  });

  test("the list starts with the newest, and can be searched and filtered", async () => {
    await openPage("/interactions", [SMITH, RAO, JONES]);
    const list = within(screen.getByRole("region", { name: "All interactions" }));
    const names = () => list.getAllByText(/^Dr /).map((name) => name.textContent);

    expect(names()).toEqual(["Dr Jones", "Dr Rao", "Dr Smith"]);

    userEvent.type(list.getByRole("searchbox"), "oncoboost");
    expect(names()).toEqual(["Dr Rao"]);
    const table = decodeURIComponent(list.getByRole("link", { name: "Download as a spreadsheet" }).href);
    expect(table).toContain("Dr Rao");
    expect(table).not.toContain("Dr Smith");

    userEvent.clear(list.getByRole("searchbox"));
    userEvent.click(list.getByRole("link", { name: "1 Overdue" }));
    await list.findByRole("link", { name: "1 Overdue", current: true });
    expect(names()).toEqual(["Dr Smith"]);
  });

  test("Today opens the doctors who were not seen for 30 days", async () => {
    await openPage("/", [SMITH, RAO, { ...JONES, date: "2026-12-16" }]);
    userEvent.click(screen.getByRole("link", { name: "2 of 3 Doctors seen in 30 days" }));

    expect(await screen.findByRole("link", { name: "1 Long ago", current: true })).toBeInTheDocument();
    expect(screen.getAllByText(/^Dr /).map((name) => name.textContent)).toEqual(["Dr Jones"]);

    userEvent.click(screen.getByRole("link", { name: "3 All" }));
    expect(screen.getAllByText(/^Dr /)).toHaveLength(3);
  });

  test("a doctor's page has every interaction with this doctor", async () => {
    await openPage("/doctors/smith", [SMITH, { ...JONES, hcp_name: "dr. smith" }, RAO]);

    expect(screen.getByText("2", { selector: "strong" })).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /Product X/ })).toHaveLength(2);
    expect(screen.queryByText(/OncoBoost/)).not.toBeInTheDocument();
  });

  test("the report opens the last day and can be copied", async () => {
    const writeText = jest.fn();
    Object.assign(navigator, { clipboard: { writeText } });
    await openPage("/report", [SMITH, RAO]);

    expect(screen.getByText("Thursday, 14 January 2027")).toBeInTheDocument();
    clickButton("Copy text");
    expect(await screen.findByRole("button", { name: "Copied" })).toBeInTheDocument();
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining("1. Dr Rao, Call"));
  });

  test("can try again when the server does not answer", async () => {
    axios.get.mockRejectedValueOnce(new Error("asleep"));
    await openPage("/doctors", [SMITH]);
    expect(screen.getByRole("alert")).toHaveTextContent("The server did not answer");

    clickButton("Try again");
    expect(await screen.findByRole("link", { name: /Dr Smith/ })).toBeInTheDocument();
  });

  test("says what the CRM does while the server wakes up", async () => {
    axios.get.mockReturnValue(new Promise(() => {}));
    renderAt("/");

    expect(screen.getByRole("status")).toHaveTextContent("Waking up the free server");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Visit notes that write themselves");
    expect(screen.getByRole("heading", { name: "The assistant saves this" })).toBeInTheDocument();
  });

  test("About does not wait for the server", async () => {
    axios.get.mockReturnValue(new Promise(() => {}));
    renderAt("/about");

    expect(screen.queryByText(/Waking up/)).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Visit notes that write themselves");
    expect(screen.getByRole("link", { name: "Open the demo" })).toHaveAttribute("href", "/");
  });

  test("only the pages without visits are for search engines", async () => {
    const noindex = '<meta name="robots" content="noindex">';
    const mainAddress = '<link rel="canonical" href="https://ai-first-hcp-interaction-crm.vercel.app/">';
    await openPage("/doctors", [SMITH]);

    expect(document.title).toBe("Doctors · HCP Interaction CRM");
    expect(document.head).toContainHTML(noindex);
    expect(document.head).not.toContainHTML("canonical");

    userEvent.click(screen.getByRole("link", { name: "Today" }));
    expect(document.title).toBe(PUBLIC_PAGES["/"].title);
    expect(document.head).not.toContainHTML(noindex);
    expect(document.head).toContainHTML(mainAddress);
  });

  test("an empty CRM asks for the first interaction", async () => {
    await openPage("/", []);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("No interactions yet");
    userEvent.click(within(screen.getByRole("main")).getByRole("button", { name: "Log interaction" }));
    expect(messageBox()).toHaveFocus();
  });

  test.each([
    ["/nothing-here", "This page doesn't exist"],
    ["/doctors/nobody", "This doctor doesn't exist"],
    ["/interactions/99", "This interaction doesn't exist"],
    ["/report/2020-01-01", "A report for this day doesn't exist"],
  ])("%s says: %s", async (address, text) => {
    await openPage(address, [SMITH]);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(text);
    expect(document.title).toBe("Not found · HCP Interaction CRM");
  });
});
