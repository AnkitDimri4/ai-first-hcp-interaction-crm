import React from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router";
import Avatar from "../components/Avatar";
import Cover from "../components/Cover";
import { DateButton } from "../components/FollowUpButtons";
import Icon from "../components/Icon";
import { SentimentFace } from "../components/Sentiment";
import WeekChart from "../components/WeekChart";
import { count, daysUntil, formatDate, getPlan, longDate, today } from "../helpers";
import { compose } from "../redux/chatSlice";
import { selectDoctors, selectFollowUps } from "../redux/interactionsSlice";
import usePageHead from "../usePageHead";
import "./Today.css";

const NUMBERS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];

const followUpsAre = (number, when) => (
  <>
    {NUMBERS[number] || number} <span>{number === 1 ? "follow-up" : "follow-ups"}</span> {number === 1 ? "is" : "are"} {when}
  </>
);

function getHeadline(states) {
  const overdue = states.filter((followUp) => followUp.state === "overdue").length;
  const dueToday = states.filter((followUp) => followUp.state === "soon" && followUp.days === 0).length;

  if (overdue > 0) return followUpsAre(overdue, "overdue");
  if (dueToday > 0) return followUpsAre(dueToday, "due today");
  return "Nothing is overdue";
}

function getAdvice({ now, soon }) {
  if (now[0]?.hasSideEffect) return `Start with ${now[0].name}: a side effect may have been mentioned.`;
  if (now[0]?.followUp.days < 0) return `Start with ${now[0].name}, who has been waiting the longest.`;
  if (now[0]) return `Start with ${now[0].name}.`;
  if (soon[0]) return `Next is ${soon[0].name}, on ${longDate(soon[0].followUp.item.follow_up_date)}.`;
  return "No follow-ups are planned for the next 7 days.";
}

// Why a doctor is in the list
function getReasons({ hasSideEffect, followUp, daysSince }) {
  return [
    hasSideEffect && { text: "Side effect mentioned", icon: "warning", isUrgent: true },
    followUp && { text: followUp.text, icon: "clock", isUrgent: followUp.state === "overdue" },
    !followUp && !hasSideEffect && { text: `No contact for ${count(daysSince, "day")}`, icon: "clock" },
  ].filter(Boolean);
}

const pageOf = ({ id }) => `/doctors/${encodeURIComponent(id)}`;

const DoctorName = ({ doctor }) => (
  <h3>
    <Link to={pageOf(doctor)}>
      {doctor.name} <Icon name="next" />
    </Link>
  </h3>
);

function Visit({ doctor }) {
  const dispatch = useDispatch();
  const { name, latest, followUp } = doctor;
  const nextStep = followUp?.item.follow_up_actions;
  const idea = latest.ai_suggested_followups?.[0];

  return (
    <li className="visit">
      <Avatar name={name} />
      <DoctorName doctor={doctor} />

      <ul className="reasons">
        {getReasons(doctor).map(({ text, icon, isUrgent }) => (
          <li key={text} className={isUrgent ? "badge urgent" : "badge"}>
            <Icon name={icon} /> {text}
          </li>
        ))}
      </ul>

      <dl>
        <div>
          <dt>
            Last time <SentimentFace value={latest.sentiment} />
          </dt>
          <dd>{latest.key_outcomes || latest.topics_discussed || "Nothing was written down."}</dd>
        </div>
        {(nextStep || idea) && (
          <div className="next-step">
            <dt>{nextStep ? "Next step" : <mark>Idea</mark>}</dt>
            <dd>{nextStep || idea}</dd>
          </div>
        )}
      </dl>

      <div className="buttons">
        <button className="button" onClick={() => dispatch(compose({ text: `I met ${name} today. ` }))}>
          <Icon name="add" /> Log visit
        </button>
        <DateButton item={followUp ? followUp.item : latest} hasDate={Boolean(followUp)} />
      </div>
    </li>
  );
}

export default function Today() {
  const items = useSelector((state) => state.interactions.items);
  const doctors = useSelector(selectDoctors);
  const followUps = Object.values(useSelector(selectFollowUps)).filter(Boolean);
  usePageHead();

  const plan = getPlan(doctors);
  const next = plan.now[0] || plan.soon[0];
  const howMany = (state) => followUps.filter((followUp) => followUp.state === state).length;

  const isRecent = (item) => daysUntil(item.date) !== null && daysUntil(item.date) > -30;
  const recent = items.filter(isRecent);
  const seen = doctors.filter((doctor) => isRecent(doctor.latest)).length;
  const responses = ["Positive", "Neutral", "Negative"].map((name) => ({
    name,
    number: recent.filter((item) => item.sentiment === name).length,
  }));

  return (
    <div className="page today">
      <Cover photo="today">
        <p>{longDate(today())}</p>
        <h1>{getHeadline(followUps)}</h1>
        <p>{getAdvice(plan)}</p>
        {next && (
          <Link className="button" to={pageOf(next)}>
            Prepare for {next.name}
          </Link>
        )}
      </Cover>

      <div className="page-body">
        <ul className="card figures">
          <li>
            <Link to="/interactions?show=overdue">
              <strong className={howMany("overdue") > 0 ? "overdue" : ""}>{howMany("overdue")}</strong> Overdue
            </Link>
          </li>
          <li>
            <Link to="/interactions?show=soon">
              <strong>{howMany("soon")}</strong> Due in 7 days
            </Link>
          </li>
          <li>
            <Link to={seen < doctors.length ? "/doctors?show=quiet" : "/doctors"}>
              <strong>
                {seen} of {doctors.length}
              </strong>{" "}
              Doctors seen in 30 days
            </Link>
          </li>
          <li className="responses">
            <strong>
              {responses.map(({ name, number }) => (
                <span key={name}>
                  <SentimentFace value={name} /> {number}
                </span>
              ))}
            </strong>{" "}
            Responses in 30 days
            <div className="response-bar" aria-hidden="true">
              {responses.map(({ name, number }) => number > 0 && <span key={name} className={name} style={{ flexGrow: number }} />)}
            </div>
          </li>
        </ul>

        <div className="column">
          <section className="card see-first">
            <h2>See first</h2>
            {plan.now.length === 0 && <p className="nothing">Nobody is waiting for you today.</p>}
            <ul>
              {plan.now.map((doctor) => (
                <Visit key={doctor.id} doctor={doctor} />
              ))}
            </ul>
          </section>

          {plan.quiet.length > 0 && (
            <section className="card">
              <h2>Time to get in touch</h2>
              <ul>
                {plan.quiet.map((doctor) => (
                  <Visit key={doctor.id} doctor={doctor} />
                ))}
              </ul>
            </section>
          )}
        </div>

        <div className="column">
          <section className="card">
            <h2>Coming up</h2>
            {plan.soon.length === 0 && <p className="nothing">Nothing is planned for the next 7 days.</p>}
            <ul>
              {plan.soon.map((doctor) => {
                const { item, text } = doctor.followUp;

                return (
                  <li key={doctor.id} className="coming">
                    <time dateTime={item.follow_up_date}>
                      {formatDate(item.follow_up_date, { weekday: "short" })}
                      <strong>{formatDate(item.follow_up_date, { day: "numeric" })}</strong>
                      {formatDate(item.follow_up_date, { month: "short" })}
                    </time>
                    <div>
                      <DoctorName doctor={doctor} />
                      <p>{item.follow_up_actions || text}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          <WeekChart items={items} />
        </div>
      </div>
    </div>
  );
}
