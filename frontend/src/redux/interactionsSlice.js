import { createAsyncThunk, createSelector, createSlice } from "@reduxjs/toolkit";
import { getInteractions, saveInteraction } from "../api";
import { getDoctors, getFollowUps } from "../helpers";

const when = (item) => `${item.date || ""} ${item.time || ""}`;
const newestFirst = (a, b) => when(b).localeCompare(when(a)) || b.id - a.id;

const hasValues = (item, values) =>
  Object.keys(values).every((key) => JSON.stringify(item[key]) === JSON.stringify(values[key]));

// `saved` is the row that the assistant says it saved. The first load has none
export const loadInteractions = createAsyncThunk("interactions/load", (saved) => getInteractions());

// Put the values back that the interaction had before the assistant changed it
export const undoChange = createAsyncThunk("interactions/undo", async (_, { dispatch, getState }) => {
  const { before } = getState().interactions.change;
  await saveInteraction(before);
  await dispatch(loadInteractions());
  return before.id;
});

const interactionsSlice = createSlice({
  name: "interactions",
  initialState: {
    items: [], // from newest to oldest
    status: "loading",
    change: null, // what the assistant saved last: { id, before }. A new interaction has no `before`
    undoStatus: "",
  },
  reducers: {
    clearChange: (state) => {
      state.change = null;
      state.undoStatus = "";
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadInteractions.pending, (state) => {
        state.status = "loading";
      })
      .addCase(loadInteractions.rejected, (state) => {
        state.status = "error";
      })
      .addCase(loadInteractions.fulfilled, (state, action) => {
        const saved = action.meta.arg;
        const old = state.items;

        state.items = [...action.payload].sort(newestFirst);
        state.status = "ready";

        // Find the row that was just saved, and keep its old version to show what changed
        const record =
          saved && action.payload.find((item) => hasValues(item, saved) && !old.some((o) => hasValues(o, item)));

        if (record) state.change = { id: record.id, before: old.find((o) => o.id === record.id) || null };
      })
      .addCase(undoChange.pending, (state) => {
        state.undoStatus = "loading";
      })
      .addCase(undoChange.rejected, (state) => {
        state.undoStatus = "error";
      })
      .addCase(undoChange.fulfilled, (state) => {
        state.change = null;
        state.undoStatus = "";
      });
  },
});

// Only worked out again when the interactions change
export const selectDoctors = createSelector((state) => state.interactions.items, getDoctors);
export const selectFollowUps = createSelector(selectDoctors, getFollowUps);

export const { clearChange } = interactionsSlice.actions;
export default interactionsSlice.reducer;
