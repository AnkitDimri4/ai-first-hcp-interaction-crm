import React, { useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useParams } from "react-router";
import { doctorId, formatTime, longDate, mentionsSideEffect } from "../helpers";
import { compose } from "../redux/chatSlice";
import { clearChange, selectDoctors, selectFollowUps, undoChange } from "../redux/interactionsSlice";
import { photoFor } from "../photos";
import usePageHead from "../usePageHead";
import Cover from "./Cover";
import Due from "./Due";
import { CalendarButton, DateButton } from "./FollowUpButtons";
import Icon from "./Icon";
import InteractionLinks from "./InteractionLinks";
import SideEffectAlert from "./SideEffectAlert";

// Like tracked changes: the old value is crossed out and the new one highlighted
function Value({ before, now, empty = "Not recorded" }) {
  if (before === now) return now || <span className="empty">{empty}</span>;

  return (
    <>
      {before && <del>{before}</del>} {now && <mark>{now}</mark>}
    </>
  );
}

function ValueList({ before, now }) {
  const all = [...new Set([...before, ...now])];
  if (all.length === 0) return <Value before="" now="" />;

  return (
    <ul className="chips">
      {all.map((item) => (
        <li key={item}>
          <Value before={before.includes(item) ? item : ""} now={now.includes(item) ? item : ""} />
        </li>
      ))}
    </ul>
  );
}

// The assistant can be wrong, so a person checks what it wrote
function ChangeBar({ isNew }) {
  const dispatch = useDispatch();
  const undoStatus = useSelector((state) => state.interactions.undoStatus);

  return (
    <div className="change-bar" role="status">
      <p>
        {undoStatus === "error"
          ? "The change could not be undone. Please try again."
          : isNew
          ? "The assistant saved this interaction. Is everything right?"
          : "The assistant changed this. Old values are crossed out."}
      </p>
      <button className="button" onClick={() => dispatch(clearChange())}>
        <Icon name="check" /> Looks right
      </button>
      {!isNew && (
        <button className="button" disabled={undoStatus === "loading"} onClick={() => dispatch(undoChange())}>
          <Icon name="undo" /> Undo
        </button>
      )}
    </div>
  );
}

export default function InteractionRecord({ record }) {
  const dispatch = useDispatch();
  const change = useSelector((state) => state.interactions.change);
  const followUp = useSelector(selectFollowUps)[record.id];
  const doctor = useSelector(selectDoctors).find((entry) => entry.id === doctorId(record));
  const pane = useRef(null);
  const { id } = useParams();
  const [Title, Heading] = id ? ["h1", "h2"] : ["h2", "h3"]; // without a number, the list is the main part
  usePageHead(id ? `${record.hcp_name || "Unknown doctor"}, interaction #${record.id}` : "Interactions");

  useEffect(() => {
    if (change) pane.current.scrollTop = 0;
  }, [change]);

  // Without a change both are the same record, so nothing is marked
  const isChanged = change?.id === record.id;
  const old = isChanged ? change.before || {} : record;
  const text = (field, format = (value) => value || "", empty) => (
    <Value before={format(old[field])} now={format(record[field])} empty={empty} />
  );
  const list = (field) => <ValueList before={old[field] || []} now={record[field] || []} />;

  const hasNextStep = [old, record].some((item) => item.follow_up_date || item.follow_up_actions);
  const ideas = record.ai_suggested_followups || [];
  const others = doctor ? doctor.items.filter((item) => item.id !== record.id) : [];

  return (
    <article className="record" aria-label={`Interaction #${record.id}`} ref={pane}>
      <Cover photo={photoFor(record)} backTo="/interactions" backText="All interactions">
        <p>Interaction #{record.id}</p>
        <Title>{text("hcp_name", undefined, "Unknown doctor")}</Title>
        <p className="facts">
          <span>
            <Icon name={record.interaction_type} /> {text("interaction_type", undefined, "No type")}
          </span>
          <span>{text("date", longDate, "No date")}</span>
          <span>{text("time", formatTime, "No time")}</span>
          <span className={`sentiment ${record.sentiment}`}>
            <Icon name={record.sentiment} /> {text("sentiment", undefined, "No response")}
          </span>
        </p>
        <button className="button" onClick={() => dispatch(compose({ aboutId: record.id }))}>
          <Icon name="edit" /> Change with the assistant
        </button>
      </Cover>

      <div className="record-body">
        {isChanged && <ChangeBar isNew={!change.before} />}

        {mentionsSideEffect(record) && <SideEffectAlert />}

        <section className="card follow-up">
          <Heading>Follow-up</Heading>
          {hasNextStep ? (
            <>
              <p className="due-date">
                {text("follow_up_date", longDate, "No date yet")}
                {followUp && <Due followUp={followUp} />}
              </p>
              <p>{text("follow_up_actions", undefined, "Nothing written down")}</p>
            </>
          ) : (
            <p>No follow-up planned.</p>
          )}

          {followUp?.state !== "done" && (
            <div className="buttons">
              {followUp && <CalendarButton item={record} />}
              <DateButton item={record} hasDate={Boolean(followUp)} />
            </div>
          )}
        </section>

        <dl className="card">
          <div>
            <dt>Topics discussed</dt>
            <dd>{text("topics_discussed")}</dd>
          </div>
          <div>
            <dt>Key outcomes</dt>
            <dd>{text("key_outcomes")}</dd>
          </div>
          <div>
            <dt>Materials shared</dt>
            <dd>{list("materials_shared")}</dd>
          </div>
          <div>
            <dt>Also present</dt>
            <dd>{list("attendees")}</dd>
          </div>
        </dl>

        {ideas.length > 0 && (
          <section className="card half">
            <Heading>Ideas from the assistant</Heading>
            <ul className="ideas">
              {ideas.map((idea) => (
                <li key={idea}>
                  {idea}
                  <button
                    className="button"
                    aria-label={`Add to follow-up: ${idea}`}
                    onClick={() =>
                      dispatch(compose({ text: `Add to the follow-up actions: ${idea}`, aboutId: record.id }))
                    }
                  >
                    <Icon name="add" /> Add
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {doctor && (
          <section className="card half">
            <Heading>
              {others.length > 0 ? `Other interactions with ${doctor.name}` : `Your first interaction with ${doctor.name}`}
            </Heading>
            {others.length > 0 && <InteractionLinks items={others} />}
            <Link className="link" to={`/doctors/${encodeURIComponent(doctor.id)}`}>
              Everything about {doctor.name}
            </Link>
          </section>
        )}
      </div>
    </article>
  );
}
