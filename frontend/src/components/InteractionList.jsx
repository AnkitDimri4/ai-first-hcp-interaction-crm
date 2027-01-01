import React, { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { Link, useParams, useSearchParams } from "react-router";
import { formatDate, spreadsheetLink } from "../helpers";
import { selectFollowUps } from "../redux/interactionsSlice";
import Avatar from "./Avatar";
import Cover from "./Cover";
import Due from "./Due";
import Filters from "./Filters";
import Icon from "./Icon";
import SearchField from "./SearchField";
import { Sentiment } from "./Sentiment";

const FILTERS = [
  { id: "all", name: "All", test: () => true },
  { id: "overdue", name: "Overdue", test: (item, followUp) => followUp?.state === "overdue" },
  { id: "soon", name: "Due soon", test: (item, followUp) => followUp?.state === "soon" },
  { id: "negative", name: "Negative", test: (item) => item.sentiment === "Negative" },
];

function hasText(item, query) {
  const text = [
    item.hcp_name,
    item.topics_discussed,
    item.key_outcomes,
    ...(item.materials_shared || []),
    ...(item.attendees || []),
  ].join(" ");

  return text.toLowerCase().includes(query.trim().toLowerCase());
}

const monthOf = (item) => formatDate(item.date, { month: "long", year: "numeric" }) || "No date";

function Row({ item, followUp }) {
  return (
    <>
      <Avatar name={item.hcp_name} />
      <strong>{item.hcp_name || "Unknown doctor"}</strong>
      <span className="date">{formatDate(item.date, { day: "numeric", month: "short" })}</span>
      <span className="topics">
        <Icon name={item.interaction_type} /> {item.topics_discussed || "No topics recorded"}
      </span>
      <Sentiment value={item.sentiment} />
      {followUp && followUp.state !== "done" && <Due followUp={followUp} />}
    </>
  );
}

export default function InteractionList({ currentId }) {
  const { items, change } = useSelector((state) => state.interactions);
  const followUps = useSelector(selectFollowUps);
  const [address] = useSearchParams();
  const [query, setQuery] = useState("");

  // With a number in the address the page is about that interaction, so its doctor is the main heading
  const { id } = useParams();
  const [Title, Month] = id ? ["h2", "h3"] : ["h1", "h2"];

  const filter = FILTERS.find((entry) => entry.id === address.get("show")) || FILTERS[0];
  const show = filter.id === "all" ? "" : `?show=${filter.id}`;
  const matching = ({ test }) => items.filter((item) => test(item, followUps[item.id]));
  const visible = matching(filter).filter((item) => hasText(item, query));
  const months = [...new Set(visible.map(monthOf))];

  // An old search must not hide the record that was just saved
  useEffect(() => {
    if (change) setQuery("");
  }, [change]);

  return (
    <section className="list" aria-label="All interactions">
      {/* Wide screens don't show this photo, and a lazy photo is only loaded when it is shown */}
      <Cover photo="interactions" loading="lazy">
        <Title>Interactions</Title>
        <p>Every meeting, call and email, the newest first</p>
        <a className="button" href={spreadsheetLink(visible)} download="interactions.csv">
          <Icon name="download" /> Download <span className="hidden">as a spreadsheet</span>
        </a>
      </Cover>

      <div className="list-body">
        <div className="card find">
          <SearchField label="Search doctors, topics, materials" value={query} onChange={setQuery} />

          <Filters
            label="Filter interactions"
            path="/interactions"
            filters={FILTERS.map((entry) => ({ ...entry, number: matching(entry).length }))}
            current={filter.id}
          />
        </div>

        {visible.length === 0 && (
          <div className="nothing">
            <p>No interactions match.</p>
            <Link className="button" to="/interactions" onClick={() => setQuery("")}>
              Show all
            </Link>
          </div>
        )}

        {months.map((month) => (
          <section key={month}>
            <Month className="month">{month}</Month>
            <ul className="card rows">
              {visible
                .filter((item) => monthOf(item) === month)
                .map((item) => (
                  <li key={item.id}>
                    <Link
                      className="row"
                      to={`/interactions/${item.id}${show}`}
                      aria-current={item.id === currentId ? "true" : undefined}
                    >
                      <Row item={item} followUp={followUps[item.id]} />
                    </Link>
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </div>
    </section>
  );
}
