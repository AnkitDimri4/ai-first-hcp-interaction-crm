import React from "react";
import { Link } from "react-router";
import Cover from "../components/Cover";
import HowItWorks, { CODE } from "../components/HowItWorks";
import usePageHead from "../usePageHead";

export default function About() {
  usePageHead();

  return (
    <div className="page">
      <Cover photo="interactions">
        <h1>Visit notes that write themselves</h1>
        <p>A CRM for medical representatives. Say what happened with a doctor, and an AI assistant fills in the record.</p>
        <div className="buttons">
          <Link className="button" to="/">
            Open the demo
          </Link>
          <a className="button" href={CODE}>
            See the code
          </a>
        </div>
      </Cover>

      <HowItWorks />
    </div>
  );
}
