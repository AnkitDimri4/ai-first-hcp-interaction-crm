import { configureStore } from "@reduxjs/toolkit";
import chatReducer from "./chatSlice";
import interactionsReducer from "./interactionsSlice";

export const createStore = () =>
  configureStore({
    reducer: { interactions: interactionsReducer, chat: chatReducer },
  });

export default createStore();
