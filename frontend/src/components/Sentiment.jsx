import React from "react";
import Icon from "./Icon";

export function Sentiment({ value }) {
  if (!value) return null;

  return (
    <span className={`sentiment ${value}`}>
      <Icon name={value} /> {value}
    </span>
  );
}

// Only the face, where there is no room for the word
export function SentimentFace({ value }) {
  if (!value) return null;

  return (
    <span className={`sentiment ${value}`} title={value}>
      <Icon name={value} />
      <span className="hidden">{value}</span>
    </span>
  );
}

// How a doctor responded over time, as a row of faces from old to new
export function SentimentHistory({ items }) {
  const values = items
    .map((item) => item.sentiment)
    .filter(Boolean)
    .slice(0, 6)
    .reverse();

  return (
    <span className="history" role="img" aria-label={`Response so far: ${values.join(", then ") || "not recorded"}`}>
      {values.map((value, index) => (
        <span key={index} className={`sentiment ${value}`}>
          <Icon name={value} />
        </span>
      ))}
    </span>
  );
}
