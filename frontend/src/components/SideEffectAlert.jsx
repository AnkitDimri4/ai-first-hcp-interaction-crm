import React from "react";
import Icon from "./Icon";

// The page only looks for certain words, so a person has to check
export default function SideEffectAlert({ when = "" }) {
  return (
    <p className="alert">
      <Icon name="warning" />
      <span>
        <strong>A side effect may have been mentioned{when}.</strong> If a patient had one, tell your company's safety
        team today.
      </span>
    </p>
  );
}
