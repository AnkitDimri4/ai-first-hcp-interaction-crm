import React from "react";
import { Link } from "react-router";
import { count, formatDate, longDate, today } from "../helpers";
import "./WeekChart.css";

// How many interactions there were on each of the last 7 days. A bar opens the report of its day
export default function WeekChart({ items }) {
  const days = [-6, -5, -4, -3, -2, -1, 0].map((day) => {
    const date = today(day);
    return { date, number: items.filter((item) => item.date === date).length };
  });
  const most = Math.max(...days.map(({ number }) => number));
  const total = days.reduce((sum, { number }) => sum + number, 0);

  return (
    <section className="card week">
      <h2>
        Last 7 days <span>{count(total, "interaction")}</span>
      </h2>
      <ol>
        {days.map(({ date, number }) => {
          const name = <span>{date === today() ? "Today" : formatDate(date, { weekday: "short" })}</span>;

          return (
            <li key={date}>
              {number === 0 ? (
                <div>{name}</div>
              ) : (
                <Link to={`/report/${date}`} aria-label={`${longDate(date)}, ${count(number, "interaction")}`}>
                  <strong>{number}</strong>
                  <span className="bar" style={{ height: `${(number / most) * 6}rem` }} />
                  {name}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
