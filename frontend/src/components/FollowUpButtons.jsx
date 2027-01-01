import React from "react";
import { useDispatch } from "react-redux";
import { calendarLink } from "../helpers";
import { compose } from "../redux/chatSlice";
import Icon from "./Icon";

// The assistant changes the date, so this only prepares the message
export function DateButton({ item, hasDate }) {
  const dispatch = useDispatch();
  const text = hasDate ? "Move the follow-up to " : "Set the follow-up to ";

  return (
    <button className="button" onClick={() => dispatch(compose({ text, aboutId: item.id }))}>
      <Icon name="calendar" /> {hasDate ? "Move date" : "Set date"}
    </button>
  );
}

export function CalendarButton({ item }) {
  return (
    <a className="button" href={calendarLink(item)} download={`follow-up-${item.id}.ics`}>
      <Icon name="calendarAdd" /> Add to calendar
    </a>
  );
}
