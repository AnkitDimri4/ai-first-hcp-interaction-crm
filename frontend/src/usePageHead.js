import { useEffect } from "react";
import { useLocation } from "react-router";

const NAME = "HCP Interaction CRM";
const SITE = "https://ai-first-hcp-interaction-crm.vercel.app";

// Only these pages are for search engines. The others show visits, which are made up and change every day.
// The home page's words are in public/index.html too, because link previews don't run this code
export const PUBLIC_PAGES = {
  "/": {
    title: `${NAME}: AI visit notes for medical reps`,
    description:
      "Tell the AI assistant about a visit, call or email with a doctor. It fills in the record, sets the follow-up and writes your daily call report.",
  },
  "/about": {
    title: `How the AI assistant works · ${NAME}`,
    description:
      "One sentence becomes a complete CRM record. See how the assistant works with React, FastAPI, LangGraph and PostgreSQL, and how you check every change.",
  },
};

const canonical = Object.assign(document.createElement("link"), { rel: "canonical" });
const robots = Object.assign(document.createElement("meta"), { name: "robots", content: "noindex" });

// The title of the tab, and what search engines may show
export default function usePageHead(title) {
  const path = useLocation().pathname.replace(/\/$/, "") || "/";

  useEffect(() => {
    const page = PUBLIC_PAGES[path];
    document.title = page?.title || [title, NAME].filter(Boolean).join(" · ");

    if (page) {
      document.querySelector('meta[name="description"]')?.setAttribute("content", page.description);
      canonical.href = SITE + path;
      document.head.append(canonical);
      robots.remove();
    } else {
      document.head.append(robots);
      canonical.remove();
    }
  }, [path, title]);
}
