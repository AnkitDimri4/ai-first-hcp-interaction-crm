import React from "react";
import { formatDate, formatTime, today } from "../helpers";
import Icon from "./Icon";
import "./HowItWorks.css";

export const CODE = "https://github.com/AnkitDimri4/ai-first-hcp-interaction-crm";

const POINTS = [
  {
    icon: "check",
    title: "You check every word",
    text: "New values are marked in yellow, and old ones are crossed out. Undo puts the old ones back.",
  },
  {
    icon: "today",
    title: "You know who to see first",
    text: "Overdue follow-ups are at the top. A visit that may mention a side effect comes before all others.",
  },
  {
    icon: "report",
    title: "Your daily report is ready",
    text: "It is made from the saved visits. Copy it, share it or print it for your manager.",
  },
];

const STEPS = [
  {
    title: "Your words go to the server",
    text: "The page is built with React. It sends your message to a FastAPI server.",
  },
  {
    title: "An agent picks a tool",
    text: "LangGraph asks the open model gpt-oss-120b. It can log, edit or list interactions, set a follow-up, and update materials.",
  },
  {
    title: "The tool saves the record",
    text: "Only one tool runs at a time. It writes to a PostgreSQL database.",
  },
  {
    title: "The page reads it back",
    text: "You see what the database holds, not what the model says it did.",
  },
];

// What the CRM does, for the About page and for every page that has no interactions to show
export default function HowItWorks() {
  return (
    <div className="page-body how-it-works">
      <section className="card example">
        <div>
          <h2>You say this</h2>
          <p className="said">
            I met <b>Dr Mehta</b> <b>today at 11</b> about the <b>Phase III results</b>. I shared <b>the PDF</b> and the
            response was <b>positive</b>. We will follow up <b>in a week</b>.
          </p>
          <p className="quiet">Type it or dictate it, in any order. Yellow shows what the assistant picks out.</p>
        </div>

        <div>
          <h2>The assistant saves this</h2>
          <dl>
            {[
              ["Doctor", "Dr Mehta"],
              ["Date", formatDate(today())],
              ["Time", formatTime("11:00")],
              ["Topics", "Phase III results"],
              ["Shared", "Phase III PDF"],
              ["Response", "Positive"],
              ["Follow-up", formatDate(today(7))],
            ].map(([name, value]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>
                  <mark>{value}</mark>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <ul className="points">
        {POINTS.map(({ icon, title, text }) => (
          <li key={title} className="card">
            <Icon name={icon} />
            <h2>{title}</h2>
            <p className="quiet">{text}</p>
          </li>
        ))}
      </ul>

      <section className="card">
        <h2>What happens after you press Send</h2>
        <ol className="steps">
          {STEPS.map(({ title, text }) => (
            <li key={title}>
              <h3>{title}</h3>
              <p className="quiet">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="card">
        <h2>Who made this</h2>
        <p>
          Ankit Dimri, a full-stack and AI developer in Dehradun, India. The doctors and visits in this demo are made up.
        </p>
        <p className="links">
          <a className="link" href={CODE}>
            Code on GitHub
          </a>
          <a className="link" href="https://linkedin.com/in/ankit-dimri-a6ab98263">
            Ankit on LinkedIn
          </a>
        </p>
        <p className="credits">
          Free photos from <a href="https://unsplash.com/license">Unsplash</a> by Vitaly Gariev, Nappy, Quilia and the
          National Cancer Institute.
        </p>
      </section>
    </div>
  );
}
