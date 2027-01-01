import React, { useState } from "react";
import { useSelector } from "react-redux";
import { Link, useSearchParams } from "react-router";
import Avatar from "../components/Avatar";
import Cover from "../components/Cover";
import Due from "../components/Due";
import Filters from "../components/Filters";
import Icon from "../components/Icon";
import SearchField from "../components/SearchField";
import { SentimentHistory } from "../components/Sentiment";
import { formatDate } from "../helpers";
import { selectDoctors } from "../redux/interactionsSlice";
import usePageHead from "../usePageHead";
import "./Doctors.css";

const FILTERS = [
  { id: "all", name: "All", test: () => true },
  { id: "overdue", name: "Overdue", test: ({ followUp }) => followUp?.state === "overdue" },
  { id: "soon", name: "Due soon", test: ({ followUp }) => followUp?.state === "soon" },
  { id: "quiet", name: "Long ago", test: ({ daysSince }) => daysSince >= 30 },
];

export default function Doctors() {
  const doctors = useSelector(selectDoctors);
  const [address] = useSearchParams();
  const [query, setQuery] = useState("");
  usePageHead("Doctors");

  const filter = FILTERS.find(({ id }) => id === address.get("show")) || FILTERS[0];
  const visible = doctors.filter(
    (doctor) => filter.test(doctor) && doctor.name.toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <div className="page doctors">
      <Cover photo="doctors">
        <h1>Doctors</h1>
        <p>Everyone you have met, called or written to</p>
      </Cover>

      <div className="page-body">
        <div className="card find">
          <SearchField label="Search doctors" value={query} onChange={setQuery} />
          <Filters
            label="Filter doctors"
            path="/doctors"
            filters={FILTERS.map((entry) => ({ ...entry, number: doctors.filter(entry.test).length }))}
            current={filter.id}
          />
        </div>

        {visible.length === 0 && (
          <div className="nothing">
            <p>No doctors match.</p>
            <Link className="button" to="/doctors" onClick={() => setQuery("")}>
              Show all
            </Link>
          </div>
        )}

        <ul className="doctor-cards">
          {visible.map(({ id, name, latest, followUp, items }) => (
            <li key={id}>
              <Link className="card" to={`/doctors/${encodeURIComponent(id)}`}>
                <Avatar name={name} />
                <span>
                  <strong>{name}</strong>
                  <Icon name={latest.interaction_type} /> {latest.interaction_type || "Interaction"}
                  {latest.date && ` on ${formatDate(latest.date, { day: "numeric", month: "short" })}`}
                </span>
                <span className="last-topics">{latest.topics_discussed || "No topics recorded"}</span>
                <span className="doctor-state">
                  <SentimentHistory items={items} />
                  {followUp ? <Due followUp={followUp} /> : "No follow-up"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
