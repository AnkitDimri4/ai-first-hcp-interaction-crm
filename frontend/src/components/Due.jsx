import React from "react";
import Icon from "./Icon";

// When a follow-up is due, looks the same on every page
export default function Due({ followUp }) {
  return (
    <span className={`badge due ${followUp.state}`}>
      <Icon name={followUp.state === "done" ? "check" : "clock"} /> {followUp.text}
    </span>
  );
}
