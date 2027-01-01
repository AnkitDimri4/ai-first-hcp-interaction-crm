import React from "react";

// A speech bubble with a medical cross. public/favicon.svg has the same shape
export default function Logo() {
  return (
    <svg className="logo" viewBox="0 0 32 32" aria-hidden="true">
      <path
        fill="#ffe26a"
        d="M8 3h16a5 5 0 0 1 5 5v11a5 5 0 0 1-5 5h-9l-6.2 5.2a.5.5 0 0 1-.8-.4V24a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5z"
      />
      <path fill="#15233b" d="M14 7.5h4v4h4v4h-4v4h-4v-4h-4v-4h4z" />
    </svg>
  );
}
