import React from "react";
import { Link } from "react-router";
import Cover from "../components/Cover";
import usePageHead from "../usePageHead";

export default function NotFound({ what = "This page" }) {
  usePageHead("Not found");

  return (
    <div className="page">
      <Cover photo="today">
        <h1>{what} doesn't exist</h1>
        <p>It may have been renamed, or the address has a typing mistake.</p>
        <Link className="button" to="/">
          Go to Today
        </Link>
      </Cover>
    </div>
  );
}
