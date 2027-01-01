import React from "react";
import { Link } from "react-router";

// The chosen filter is part of the address, so other pages can link to a filtered list
export default function Filters({ label, path, filters, current }) {
  return (
    <nav className="filters" aria-label={label}>
      {filters.map(({ id, name, number }) => (
        <Link
          key={id}
          to={id === "all" ? path : `${path}?show=${id}`}
          aria-current={id === current ? "true" : undefined}
        >
          <strong>{number}</strong> {name}
        </Link>
      ))}
    </nav>
  );
}
