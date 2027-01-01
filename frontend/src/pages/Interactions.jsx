import React from "react";
import { useSelector } from "react-redux";
import { useParams } from "react-router";
import InteractionList from "../components/InteractionList";
import InteractionRecord from "../components/InteractionRecord";
import NotFound from "./NotFound";
import "./Interactions.css";

// The list and one record side by side. Smaller screens show the list first, and a record when it is opened
export default function Interactions() {
  const { id } = useParams();
  const items = useSelector((state) => state.interactions.items);
  const record = id ? items.find((item) => String(item.id) === id) : items[0];

  return (
    <div className={id ? "interactions record-open" : "interactions"}>
      <InteractionList currentId={record?.id} />
      {record ? <InteractionRecord key={record.id} record={record} /> : <NotFound what="This interaction" />}
    </div>
  );
}
