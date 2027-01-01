import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { sendMessage } from "../api";
import { clearChange, loadInteractions, undoChange } from "./interactionsSlice";

export const ask = createAsyncThunk(
  "chat/ask",
  async ({ text, aboutId }, { dispatch, getState }) => {
    dispatch(clearChange());

    // Without a number the assistant changes the latest interaction
    const { reply, fields } = await sendMessage(aboutId ? `For interaction #${aboutId}: ${text}` : text);

    // No fields means that nothing was saved
    if (!fields || Object.keys(fields).length === 0) return { reply };

    // Show what the database holds, not what the reply says
    await dispatch(loadInteractions(fields));
    return { reply, recordId: getState().interactions.change?.id };
  },
  { condition: (_, { getState }) => !getState().chat.isSending }
);

const chatSlice = createSlice({
  name: "chat",
  initialState: {
    messages: [],
    draft: "",
    aboutId: null, // the interaction that the next message is about
    isSending: false,
    isOpen: false, // small screens show the assistant instead of the page
    focusCount: 0, // goes up when a button wants the user to type something
  },
  reducers: {
    setDraft: (state, action) => {
      state.draft = action.payload;
    },
    clearAbout: (state) => {
      state.aboutId = null;
    },
    // Used by the buttons on the pages: open the assistant with a message that the user only has to finish
    compose: (state, action) => {
      const { text, aboutId = null } = action.payload;
      if (text !== undefined) state.draft = text;
      state.aboutId = aboutId;
      state.isOpen = true;
      state.focusCount += 1;
    },
    showAssistant: (state, action) => {
      state.isOpen = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(ask.pending, (state, { meta }) => {
        state.messages.push({ from: "user", ...meta.arg });
        state.isSending = true;
        state.draft = "";
        state.aboutId = null; // or a new interaction would overwrite this one
      })
      .addCase(ask.fulfilled, (state, { payload }) => {
        state.messages.push({
          from: "assistant",
          text: payload.reply || "Nothing was saved.",
          recordId: payload.recordId,
        });
        state.isSending = false;
      })
      .addCase(ask.rejected, (state, { meta }) => {
        state.messages.push({
          from: "assistant",
          text: "Something went wrong. The server did not confirm that anything was saved.",
        });
        state.isSending = false;

        // Put the text back, so that it can be sent again
        if (!state.draft) {
          state.draft = meta.arg.text;
          state.aboutId = meta.arg.aboutId || null;
        }
      })
      .addCase(undoChange.fulfilled, (state, { payload }) => {
        state.messages.push({ from: "page", text: `You undid the change to interaction #${payload}.` });
      });
  },
});

export const { setDraft, clearAbout, compose, showAssistant } = chatSlice.actions;
export default chatSlice.reducer;
