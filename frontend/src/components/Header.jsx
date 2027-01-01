import React from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, NavLink } from "react-router";
import { compose, showAssistant } from "../redux/chatSlice";
import Icon from "./Icon";
import Logo from "./Logo";

const PAGES = [
  { path: "/", name: "Today", icon: "today" },
  { path: "/doctors", name: "Doctors", icon: "doctors" },
  { path: "/interactions", name: "Interactions", icon: "interactions" },
  { path: "/report", name: "Report", icon: "report" },
];

// On phones the menu moves to the bottom and also has the assistant
export default function Header() {
  const dispatch = useDispatch();
  const isAssistantOpen = useSelector((state) => state.chat.isOpen);

  return (
    <header className="top">
      <Link className="brand" to="/" onClick={() => dispatch(showAssistant(false))}>
        <Logo /> HCP Interaction CRM
      </Link>

      <nav className="menu" aria-label="Main">
        {PAGES.map(({ path, name, icon }) => (
          <NavLink key={path} to={path} end={path === "/"} onClick={() => dispatch(showAssistant(false))}>
            <Icon name={icon} /> {name}
          </NavLink>
        ))}
        <button className="menu-assistant" aria-pressed={isAssistantOpen} onClick={() => dispatch(showAssistant(true))}>
          <Icon name="assistant" /> Assistant
        </button>
      </nav>

      <NavLink className="about-link" to="/about" onClick={() => dispatch(showAssistant(false))}>
        About
      </NavLink>

      <button className="log-button" onClick={() => dispatch(compose({ text: "" }))}>
        <Icon name="add" /> Log interaction
      </button>
    </header>
  );
}
