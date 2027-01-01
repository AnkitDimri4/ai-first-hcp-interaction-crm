import React from "react";
import { Link } from "react-router";
import { formatDate } from "../helpers";
import Icon from "./Icon";
import { Sentiment } from "./Sentiment";

// A short list of interactions with one doctor, newest first
export default function InteractionLinks({ items }) {
  return (
    <ul className="interaction-links">
      {items.map((item) => (
        <li key={item.id}>
          <Link to={`/interactions/${item.id}`}>
            <span>{formatDate(item.date) || "No date"}</span>
            <span className="topics">
              <Icon name={item.interaction_type} /> {item.topics_discussed || "No topics recorded"}
            </span>
            <Sentiment value={item.sentiment} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
