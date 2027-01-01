import React, { useState } from "react";
import { useSelector } from "react-redux";
import { Link, useParams } from "react-router";
import Cover from "../components/Cover";
import Icon from "../components/Icon";
import { Sentiment } from "../components/Sentiment";
import { count, countTypes, doctorId, formatDate, formatTime, longDate, reportText, toDate } from "../helpers";
import usePageHead from "../usePageHead";
import NotFound from "./NotFound";
import "./Report.css";

// What a medical rep sends to the manager at the end of the day
export default function Report() {
  const { date: dateInAddress } = useParams();
  const items = useSelector((state) => state.interactions.items);
  const [copied, setCopied] = useState(""); // the date of the report that was copied
  const [error, setError] = useState("");

  const dates = [...new Set(items.map((item) => item.date))].filter(toDate); // from newest to oldest
  const date = dateInAddress || dates[0];
  const position = dates.indexOf(date);
  usePageHead(position === -1 ? "Not found" : "Daily call report");

  if (position === -1) return <NotFound what="A report for this day" />;

  const calls = items.filter((item) => item.date === date).reverse(); // from morning to evening
  const text = reportText(date, calls);
  const doctors = new Set(calls.map(doctorId)).size;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(date);
      setError("");
    } catch {
      setError("The browser did not allow copying. Print the report instead.");
    }
  };

  const dayLink = (day, label, icon) =>
    day ? (
      <Link className="button" to={`/report/${day}`} aria-label={`${label}, ${longDate(day)}`}>
        <Icon name={icon} />
      </Link>
    ) : (
      <span className="button" aria-hidden="true">
        <Icon name={icon} />
      </span>
    );

  return (
    <div className="page report">
      <Cover photo="report">
        <h1>Daily call report</h1>

        <div className="days">
          {dayLink(dates[position + 1], "Earlier report", "previous")}
          <p>
            <strong>{longDate(date)}</strong>
            {count(doctors, "doctor")}, {countTypes(calls)}
          </p>
          {dayLink(dates[position - 1], "Later report", "next")}
        </div>

        <div className="buttons">
          <button className="button" onClick={copy}>
            <Icon name={copied === date ? "check" : "copy"} /> {copied === date ? "Copied" : "Copy text"}
          </button>
          {navigator.share && (
            <button
              className="button"
              onClick={() => navigator.share({ title: `Daily call report, ${longDate(date)}`, text }).catch(() => {})}
            >
              <Icon name="share" /> Share
            </button>
          )}
          <button className="button" onClick={() => window.print()}>
            <Icon name="print" /> Print
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
      </Cover>

      <div className="page-body">
        <ol className="card">
          {calls.map((call) => (
            <li key={call.id}>
              <p className="call-time">
                <strong>{formatTime(call.time) || "No time"}</strong>
                <span>
                  <Icon name={call.interaction_type} /> {call.interaction_type}
                </span>
              </p>

              <div>
                <h2>
                  <Link to={`/interactions/${call.id}`}>{call.hcp_name || "Unknown doctor"}</Link>
                  <Sentiment value={call.sentiment} />
                </h2>
                <p>{call.topics_discussed || "No topics recorded"}</p>
                <dl>
                  {[
                    ["Outcome", call.key_outcomes],
                    ["Also present", (call.attendees || []).join(", ")],
                    ["Shared", (call.materials_shared || []).join(", ")],
                    ["Next step", call.follow_up_actions],
                    ["Follow-up", formatDate(call.follow_up_date)],
                  ].map(
                    ([label, value]) =>
                      value && (
                        <div key={label}>
                          <dt>{label}</dt>
                          <dd>{value}</dd>
                        </div>
                      )
                  )}
                </dl>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
