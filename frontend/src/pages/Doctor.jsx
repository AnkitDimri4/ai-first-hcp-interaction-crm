import React from "react";
import { useDispatch, useSelector } from "react-redux";
import { useParams } from "react-router";
import Cover from "../components/Cover";
import { CalendarButton, DateButton } from "../components/FollowUpButtons";
import Icon from "../components/Icon";
import InteractionLinks from "../components/InteractionLinks";
import { Sentiment, SentimentHistory } from "../components/Sentiment";
import SideEffectAlert from "../components/SideEffectAlert";
import { formatDate, longDate } from "../helpers";
import { compose } from "../redux/chatSlice";
import { selectDoctors } from "../redux/interactionsSlice";
import usePageHead from "../usePageHead";
import NotFound from "./NotFound";
import "./Doctor.css";

export default function Doctor() {
  const dispatch = useDispatch();
  const { id } = useParams();
  const doctor = useSelector(selectDoctors).find((entry) => entry.id === id);
  usePageHead(doctor ? doctor.name : "Not found");

  if (!doctor) return <NotFound what="This doctor" />;

  const { name, items, latest, followUp, hasSideEffect, materials, people } = doctor;

  return (
    <div className="page doctor">
      <Cover photo="doctor" backTo="/doctors" backText="All doctors">
        <h1>{name}</h1>
        <p>Last contact: {formatDate(latest.date) || "no date"}</p>
        <button className="button" onClick={() => dispatch(compose({ text: `I met ${name} today. ` }))}>
          <Icon name="add" /> Log visit
        </button>
      </Cover>

      <div className="page-body">
        <ul className="card figures">
          <li>
            <strong>{items.length}</strong> {items.length === 1 ? "Interaction" : "Interactions"}
          </li>
          <li>
            <strong>
              <SentimentHistory items={items} />
            </strong>{" "}
            Responses so far
          </li>
          <li>
            <strong className={followUp?.state}>{followUp ? followUp.text : "None"}</strong> Next follow-up
          </li>
        </ul>

        {hasSideEffect && <SideEffectAlert when=" last time" />}

        <section className="card brief">
          <h2>Before you go in</h2>
          <dl>
            <div>
              <dt>Last time</dt>
              <dd>
                <Sentiment value={latest.sentiment} />
                <p>{latest.key_outcomes || latest.topics_discussed || "Nothing was written down."}</p>
              </dd>
            </div>
            <div>
              <dt>Next step</dt>
              <dd>
                {followUp ? (
                  <>
                    <p>{followUp.item.follow_up_actions || "Get back in touch."}</p>
                    <p>{longDate(followUp.item.follow_up_date)}</p>
                    <div className="buttons">
                      <CalendarButton item={followUp.item} />
                      <DateButton item={followUp.item} hasDate />
                    </div>
                  </>
                ) : (
                  "No follow-up is planned."
                )}
              </dd>
            </div>
            <div>
              <dt>Already has</dt>
              <dd>
                {materials.length > 0 ? (
                  <ul className="chips">
                    {materials.map((material) => (
                      <li key={material}>{material}</li>
                    ))}
                  </ul>
                ) : (
                  "You haven't shared any materials yet."
                )}
              </dd>
            </div>
            {people.length > 0 && (
              <div>
                <dt>You also met</dt>
                <dd>{people.join(", ")}</dd>
              </div>
            )}
          </dl>
        </section>

        <section className="card">
          <h2>All interactions</h2>
          <InteractionLinks items={items} />
        </section>
      </div>
    </div>
  );
}
