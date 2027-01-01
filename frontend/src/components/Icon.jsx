import React from "react";

const FACE = "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M9 9.5h.01 M15 9.5h.01";

// Line icons on a 24 x 24 grid. Types and sentiments use the names that the server saves
const PATHS = {
  Meeting:
    "M9.5 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z M3 20v-1a5 5 0 0 1 5-5h3a5 5 0 0 1 5 5v1 M16 4.3a3.5 3.5 0 0 1 0 6.4 M21 20v-1a5 5 0 0 0-3.5-4.8",
  Call: "M21 16.5v2.6a2 2 0 0 1-2.2 2A17 17 0 0 1 3 5.2 2 2 0 0 1 5 3h2.6a1.5 1.5 0 0 1 1.5 1.2l.6 2.7a1.5 1.5 0 0 1-.4 1.4L8 9.6a13 13 0 0 0 6.4 6.4l1.3-1.3a1.5 1.5 0 0 1 1.4-.4l2.7.6a1.5 1.5 0 0 1 1.2 1.6z",
  Email: "M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z M3.5 6.5L12 13l8.5-6.5",
  Conference: "M3 4h18 M5 4v11h14V4 M12 15v3 M8 21l4-3 4 3",
  Positive: `${FACE} M8 14a4.8 4.8 0 0 0 8 0`,
  Neutral: `${FACE} M8.5 15h7`,
  Negative: `${FACE} M8 16.5a4.8 4.8 0 0 1 8 0`,
  today: "M4 6h16v14H4z M8 3v4 M16 3v4 M4 11h16 M9 15.5l2 2 4-4",
  doctors: "M7 3H5v6a5 5 0 0 0 10 0V3h-2 M10 14v2a5 5 0 0 0 10 0v-1 M20 15a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
  interactions: "M8 6h12 M8 12h12 M8 18h12 M4 6h.01 M4 12h.01 M4 18h.01",
  report: "M6 3h8l4 4v14H6z M14 3v4h4 M9 12h6 M9 16h6",
  assistant: "M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-8l-5 4v-4H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z M12 7.5v6 M9 10.5h6",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z M20 20l-4-4",
  calendar: "M4 6h16v14H4z M8 3v4 M16 3v4 M4 11h16",
  calendarAdd: "M4 6h16v14H4z M8 3v4 M16 3v4 M4 10h16 M12 12.5v5 M9.5 15h5",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 7.5V12l3 2",
  edit: "M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z",
  add: "M12 5v14 M5 12h14",
  back: "M20 12H5 M11 18l-6-6 6-6",
  previous: "M15 5l-7 7 7 7",
  next: "M9 5l7 7-7 7",
  close: "M18 6L6 18 M6 6l12 12",
  check: "M5 12.5l5 5L19 7",
  undo: "M4 9h10a5.5 5.5 0 0 1 0 11H8 M8 5L4 9l4 4",
  warning: "M12 4L2.5 20h19z M12 10v4 M12 17h.01",
  microphone: "M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z M5 11a7 7 0 0 0 14 0 M12 18v3",
  copy: "M9 9h11v11H9z M5 15H4V4h11v1",
  download: "M12 4v11 M7.5 11l4.5 4.5 4.5-4.5 M5 20h14",
  print: "M7 9V3h10v6 M7 18H4v-7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v7h-3 M7 14h10v7H7z",
  share: "M12 15V3 M8 7l4-4 4 4 M6 11H5v10h14V11h-1",
};

export default function Icon({ name }) {
  if (!PATHS[name]) return null;

  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
