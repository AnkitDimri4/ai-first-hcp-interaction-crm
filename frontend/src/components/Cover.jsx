import React from "react";
import { Link } from "react-router";
import photos from "../photos";
import Icon from "./Icon";
import "./Cover.css";

// The top of every page: its headline next to a photo. The photo is decoration, so screen readers skip it
export default function Cover({ photo, loading, backTo, backText, children }) {
  const { large, small, focus } = photos[photo];

  return (
    <header className="cover">
      <img
        src={large}
        srcSet={`${small} 900w, ${large} 1600w`}
        sizes="(min-width: 760px) 50vw, 100vw"
        style={{ objectPosition: focus }}
        loading={loading}
        alt=""
      />
      {backTo && (
        <Link className="back" to={backTo}>
          <Icon name="back" /> {backText}
        </Link>
      )}
      <div className="cover-text">{children}</div>
    </header>
  );
}
