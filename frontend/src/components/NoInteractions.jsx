import React from "react";
import { useDispatch, useSelector } from "react-redux";
import { compose } from "../redux/chatSlice";
import { loadInteractions } from "../redux/interactionsSlice";
import usePageHead from "../usePageHead";
import Cover from "./Cover";
import HowItWorks from "./HowItWorks";
import Icon from "./Icon";
import "./NoInteractions.css";

// Shown instead of a page: while the first interactions load, when that fails, or when there are none
export default function NoInteractions() {
  const dispatch = useDispatch();
  const status = useSelector((state) => state.interactions.status);
  usePageHead();

  return (
    <div className={`page no-interactions ${status}`}>
      <Cover photo="today">
        {status === "loading" && (
          <>
            <h1>Visit notes that write themselves</h1>
            <p>
              A CRM for medical representatives. Say what happened with a doctor, and an AI assistant fills in the
              record.
            </p>
            <p className="waking" role="status">
              Waking up the free server. The demo opens by itself in up to a minute.
            </p>
          </>
        )}

        {status === "error" && (
          <>
            <h1>The interactions could not be loaded</h1>
            <p role="alert">The server did not answer. It may still be waking up.</p>
            <button className="button" onClick={() => dispatch(loadInteractions())}>
              Try again
            </button>
          </>
        )}

        {status === "ready" && (
          <>
            <h1>No interactions yet</h1>
            <p>Tell the assistant about your first meeting, call or email with a doctor. It fills in the record.</p>
            <button className="button" onClick={() => dispatch(compose({}))}>
              <Icon name="add" /> Log interaction
            </button>
          </>
        )}
      </Cover>

      <HowItWorks />
    </div>
  );
}
