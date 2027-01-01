import React, { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate } from "react-router";
import { ask, clearAbout, setDraft, showAssistant } from "../redux/chatSlice";
import useDictation from "../useDictation";
import Icon from "./Icon";
import "./AssistantPanel.css";

const EXAMPLES = [
  "I met Dr Smith today at 3 PM about Product X. I shared brochures and the response was positive. We will follow up on 25 March.",
  "Please move the follow-up for my latest interaction to next Monday.",
  "Show me the last 3 interactions and summarize their sentiments.",
];

export default function AssistantPanel() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { messages, draft, aboutId, isSending, focusCount } = useSelector((state) => state.chat);
  const [isSlow, setIsSlow] = useState(false);
  const input = useRef(null);
  const log = useRef(null);

  const typedBefore = useRef(""); // dictated words come after what is already there
  const dictation = useDictation((words) => dispatch(setDraft(`${typedBefore.current} ${words}`.trim())));

  // A button on a page has prepared a message: put the cursor behind it
  useEffect(() => {
    if (focusCount === 0) return;
    input.current.focus();
    input.current.setSelectionRange(input.current.value.length, input.current.value.length);
  }, [focusCount]);

  useEffect(() => {
    if (messages.length > 0) log.current.scrollTop = log.current.scrollHeight;
  }, [messages, isSlow]);

  useEffect(() => {
    if (!isSending) return undefined;

    const timer = setTimeout(() => setIsSlow(true), 8000);
    return () => {
      clearTimeout(timer);
      setIsSlow(false);
    };
  }, [isSending]);

  const openRecord = (id) =>
    navigate(`/interactions/${id}`, { replace: window.location.pathname === `/interactions/${id}` });

  const send = async (event) => {
    event.preventDefault();
    if (!draft.trim()) return;

    const { payload } = await dispatch(ask({ text: draft.trim(), aboutId }));
    if (payload?.recordId) openRecord(payload.recordId);
  };

  const fillIn = (text) => {
    dispatch(setDraft(text));
    input.current.focus();
  };

  return (
    <section className="assistant" aria-label="Assistant">
      <h2>Assistant</h2>

      <div className="log" role="log" ref={log}>
        {messages.length === 0 && (
          <>
            <p>Describe a meeting, call or email in your own words. I fill in the record and save it.</p>
            <ul className="examples">
              {EXAMPLES.map((text) => (
                <li key={text}>
                  <button onClick={() => fillIn(text)}>{text}</button>
                </li>
              ))}
            </ul>
          </>
        )}

        {messages.map((message, index) => (
          <div key={index} className={`message from-${message.from}`}>
            {message.aboutId && <span className="about-id">About interaction #{message.aboutId}</span>}
            <p>{message.text}</p>
            {message.recordId && (
              <button
                className="button"
                onClick={() => {
                  openRecord(message.recordId);
                  dispatch(showAssistant(false));
                }}
              >
                Open interaction #{message.recordId}
              </button>
            )}
          </div>
        ))}

        {isSending && (
          <p className="waiting">
            {isSlow ? "Still working. This demo uses free plans, so it can take up to a minute." : "Working on it…"}
          </p>
        )}
      </div>

      <form className="composer" onSubmit={send}>
        {aboutId && (
          <p className="about">
            Changing interaction #{aboutId}
            <button type="button" aria-label="Stop changing this interaction" onClick={() => dispatch(clearAbout())}>
              <Icon name="close" />
            </button>
          </p>
        )}
        <textarea
          ref={input}
          rows={3}
          aria-label="Message to the assistant"
          placeholder={aboutId ? "What should change?" : "What happened, or what should change?"}
          value={draft}
          onChange={(e) => dispatch(setDraft(e.target.value))}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) send(e);
          }}
        />
        {dictation.error && (
          <p className="dictation-error" role="alert">
            {dictation.error}
          </p>
        )}
        <div className="composer-buttons">
          {dictation.isSupported && (
            <button
              type="button"
              className="dictate"
              aria-pressed={dictation.isListening}
              onClick={() => {
                typedBefore.current = draft;
                dictation.toggle();
              }}
            >
              <Icon name="microphone" /> {dictation.isListening ? "Listening…" : "Dictate"}
            </button>
          )}
          <button className="send" disabled={isSending || !draft.trim()}>
            Send
          </button>
        </div>
      </form>

      <p className="demo-note">
        Public demo. Please don't enter real patient or doctor details.{" "}
        <Link to="/about" onClick={() => dispatch(showAssistant(false))}>
          How it works
        </Link>
      </p>
    </section>
  );
}
