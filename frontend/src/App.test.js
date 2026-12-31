import { act, fireEvent, render, screen } from "@testing-library/react";
import { configureStore } from "@reduxjs/toolkit";
import { Provider } from "react-redux";
import axios from "axios";
import App from "./App";
import interactionsReducer from "./redux/interactionsSlice";

jest.mock("axios", () => ({ __esModule: true, default: { post: jest.fn() } }));

const DR_SMITH = {
  hcp_name: "Dr Smith",
  interaction_type: "Meeting",
  date: "2026-12-31",
  time: "15:00",
  attendees: [],
  topics_discussed: "Product X efficiency",
  materials_shared: ["brochures"],
  sentiment: "Positive",
  follow_up_date: null,
  key_outcomes: "",
  follow_up_actions: "",
  ai_suggested_followups: [],
};

const answer = (reply, fields = {}) => ({ data: { reply, fields } });

beforeEach(() => {
  const store = configureStore({ reducer: { interactions: interactionsReducer } });

  render(
    <Provider store={store}>
      <App />
    </Provider>
  );
});

function send(text) {
  fireEvent.change(screen.getByPlaceholderText(/describe interaction/i), { target: { value: text } });
  fireEvent.click(screen.getByRole("button"));
}

test("shows what the server saved, in the chat and in the form", async () => {
  axios.post.mockResolvedValueOnce(answer("✅ Interaction #1 logged: Dr Smith", DR_SMITH));
  send("I met Dr Smith today at 3 PM");

  expect(await screen.findByText("✅ Interaction #1 logged: Dr Smith")).toBeInTheDocument();
  expect(screen.getByDisplayValue("Dr Smith")).toBeInTheDocument();
  expect(screen.getByDisplayValue("brochures")).toBeInTheDocument();
});

test("does not say logged when nothing was saved", async () => {
  axios.post.mockResolvedValueOnce(answer("Which doctor?\n\nℹ️ Nothing was saved or changed."));
  send("I met someone today at 3 PM");

  expect(await screen.findByText(/Nothing was saved/)).toBeInTheDocument();
  expect(screen.queryByText(/logged/i)).not.toBeInTheDocument();
});

test("does not say logged when the request fails", async () => {
  jest.spyOn(console, "error").mockImplementation(() => {});
  axios.post.mockRejectedValueOnce(new Error("no connection"));
  send("I met Dr Smith today at 3 PM");

  expect(await screen.findByText(/did not confirm that anything was saved/)).toBeInTheDocument();
  expect(screen.queryByText(/logged/i)).not.toBeInTheDocument();
});

test("a new record clears what the old one had", async () => {
  axios.post.mockResolvedValueOnce(answer("first", DR_SMITH));
  send("I met Dr Smith");
  await screen.findByText("first");

  axios.post.mockResolvedValueOnce(
    answer("second", {
      ...DR_SMITH,
      hcp_name: "Dr Jones",
      interaction_type: "",
      topics_discussed: "",
      materials_shared: [],
    })
  );
  send("I met Dr Jones");
  await screen.findByText("second");

  expect(screen.getByDisplayValue("Dr Jones")).toBeInTheDocument();
  expect(screen.getByRole("combobox")).toHaveValue("");
  expect(screen.queryByDisplayValue("brochures")).not.toBeInTheDocument();
  expect(screen.queryByDisplayValue("Product X efficiency")).not.toBeInTheDocument();
});

test("a second click while waiting does not save twice", async () => {
  let finish;
  axios.post.mockReturnValueOnce(new Promise((resolve) => (finish = resolve)));
  send("I met Dr Smith today at 3 PM");
  fireEvent.click(screen.getByRole("button"));

  expect(axios.post).toHaveBeenCalledTimes(1);
  await act(async () => finish(answer("done")));
  expect(screen.getByRole("button")).toBeEnabled();
});
