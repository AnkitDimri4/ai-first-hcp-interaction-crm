import React from "react";
import { doctorId } from "../helpers";

// The first letters of a doctor's name. A doctor has the same colour on every page
export default function Avatar({ name }) {
  const id = doctorId({ hcp_name: name });
  const letters = id.split("-").map((word) => word.charAt(0)).slice(0, 2).join("");
  const tint = [...id].reduce((sum, letter) => (sum * 3 + letter.charCodeAt(0)) % 1009, 0) % 6;

  return (
    <span className={`avatar tint-${tint}`} aria-hidden="true">
      {letters.toUpperCase() || "?"}
    </span>
  );
}
