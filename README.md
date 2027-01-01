

---

# AI-First HCP Interaction CRM

An **intelligent CRM system** for Life Sciences field representatives to log and manage interactions with **Healthcare Professionals (HCPs)**. This **AI-First CRM** uses a **natural language AI assistant** to automatically extract structured information from user prompts, **eliminating manual form filling** and streamlining CRM workflows.

---

> #### **Live Demo:** [https://ai-first-hcp-interaction-crm.vercel.app/](https://ai-first-hcp-interaction-crm.vercel.app/)  
> The free server sleeps when nobody uses it, so the first visit can take up to a minute.

<img alt="The Today page shows who to see first and what comes next, with the assistant on the right" src="docs/today.webp" />

<sub>The doctors and visits in the pictures are made up.</sub>

---
> ### Example Prompts / Testing
> - You can test the AI agent using the following example prompts for each tool:
>   - **Log Interaction (`log_interaction_tool`)**
>     - "I met Dr Smith today at 3 PM for a meeting about Product X efficiency. John from marketing also attended. I shared brochures and the response was positive. We will follow up on 25 March."
>   - **Edit Interaction (`edit_interaction_tool`)**
>     - "Update the last interaction: the HCP name is actually Dr John and the sentiment should be Negative."
>     - "For my most recent interaction, change the time to 4 PM and add that we discussed pricing as well."
>   - **Add Follow-up (`add_followup_tool`)**
>     - "Set the follow-up date for the last interaction to 30 March 2026."
>     - "Please move the follow-up for my latest interaction to next Monday."
>   - **Update Materials (`update_materials_tool`)**
>     - "Also note that I shared the OncoBoost Phase III PDF in the last meeting."
>     - "Update the materials shared for my last interaction to: brochures, OncoBoost Phase III PDF, dosing guidelines."
>   - **List / Get Interactions (`get_interactions_tool`)**
>     - "Show me the last 3 interactions and summarize their sentiments."
>     - "List my recent interactions with Dr Smith and tell me the sentiment for each.
---

## Overview

- Users communicate with an **AI assistant** through natural language prompts.
- The **backend AI agent** (LangGraph + Groq LLM) extracts structured fields:
  - HCP Name, Date, Time, Topics, Materials Shared, Sentiment, Follow-up Actions, Key Outcomes
- All interactions are saved in **PostgreSQL** via **SQLAlchemy**.
- The **React frontend** opens the saved record with the new values marked, so the user can check what the AI wrote.

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Backend | FastAPI, Python 3.10+, LangGraph, LangChain, Groq LLM |
| Database | PostgreSQL, SQLAlchemy |
| Frontend | React 18, Redux Toolkit, React Router, Axios, CSS |
| Hosting | Render (backend), Vercel (frontend) |

---

## Architecture

```mermaid
flowchart LR
    page["React + Redux<br/>pages and AI assistant"]
    agent["FastAPI + LangGraph agent<br/>Groq: openai/gpt-oss-120b"]
    db[("PostgreSQL<br/>hcp_interactions")]

    page -- "POST /agent/chat" --> agent
    agent --> log_interaction --> db
    agent --> edit_interaction --> db
    agent --> get_interactions --> db
    agent --> add_followup --> db
    agent --> update_materials --> db
    db -- "GET /tools/interactions" --> page
```

### Backend Flow

1. The **frontend** sends a `POST /agent/chat` request with the user’s message.
2. The **LangGraph AI agent** decides which tool to invoke:

   * `log_interaction` – create new interaction
   * `edit_interaction` – update specific fields
   * `get_interactions` – fetch recent interactions
   * `add_followup` – set or move follow-up dates
   * `update_materials` – update shared materials
3. Tools read/write data in the **PostgreSQL database**.
4. The backend returns the **saved record** and a message that says what was saved.
5. The frontend loads the records again and opens the saved one, so it always shows what is in the database.

### Frontend Pages

The **AI assistant** is on every page: on the right side of a computer screen, and behind its own button on a phone.

| Page | What it is for |
|------|----------------|
| **Today** | Who to see first and why, and the follow-ups of the next 7 days |
| **Doctors** | Every doctor with the last contact and the next follow-up, with search and filters |
| **One doctor** | Before a visit: what happened last time, the next step, and what the doctor already has |
| **Interactions** | Every meeting, call and email, with search, filters and a spreadsheet to download |
| **Report** | The daily call report, to copy, share or print |
| **About** | How the assistant works, with an example |

After a change, the record shows the old and the new values, and **Undo** puts the old ones back:

<img alt="A record after a change by the assistant: old values are crossed out, new ones are highlighted" src="docs/changed-record.webp" />

---

## Project Structure & Separate READMEs

For detailed setup, architecture, and usage, see the separate README files in the repository:  

- **Backend:** [backend README](https://github.com/AnkitDimri4/ai-first-hcp-interaction-crm/blob/main/backend/README.md)  
- **Frontend:** [frontend README](https://github.com/AnkitDimri4/ai-first-hcp-interaction-crm/blob/main/frontend/README.md)  

> Each README contains installation instructions, environment variable setup, API documentation (backend), and running the development server (frontend).

---

## Key Features

- **AI-Driven Interaction Logging:** Automatically extracts HCP name, date, topics, materials shared, sentiment, follow-up actions, and outcomes from free-text input.
- **Editable Interactions:** Update only specified fields without overwriting the entire record.
- **Follow-Up Management:** Automatically suggest or adjust follow-up actions.
- **Material Updates:** Track and update materials shared during interactions.
- **Summary Retrieval:** Fetch and summarize recent interactions for quick review.
- **Review and Undo:** See what the AI wrote or changed, and put the old values back with one click.
- **Daily Plan:** Doctors with an overdue follow-up come first. The next 7 days and doctors without contact for 30 days are on the same page.
- **Calendar and Spreadsheet:** Add a follow-up to your calendar, and download all interactions for Excel or Google Sheets.
- **Side Effects:** Point out a record that may mention a side effect, because companies must hear about them quickly.
- **Dictation:** Speak instead of typing, in browsers that support it.
- **Mobile Friendly:** Every page works on a phone.

---

## Author

**Ankit Dimri**  
Full-Stack & AI Developer  
📍 Dehradun, India  

[![GitHub](https://img.shields.io/badge/GitHub-AnkitDimri4-black?logo=github)](https://github.com/AnkitDimri4)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-Ankit%20Dimri-blue?logo=linkedin)](https://linkedin.com/in/ankit-dimri-a6ab98263)
[![LeetCode](https://img.shields.io/badge/LeetCode-Profile-orange?logo=leetcode)](https://leetcode.com/u/user4612MW/)

### Technologies Used in This Project

### Backend
![Python](https://img.shields.io/badge/Language-Python-blue?logo=python)
![FastAPI](https://img.shields.io/badge/Framework-FastAPI-green?logo=fastapi)
![PostgreSQL](https://img.shields.io/badge/Database-PostgreSQL-blue?logo=postgresql)
![SQLAlchemy](https://img.shields.io/badge/ORM-SQLAlchemy-red)
![LangGraph](https://img.shields.io/badge/AI-LangGraph-purple)
![LangChain](https://img.shields.io/badge/AI-LangChain-black)
![Groq](https://img.shields.io/badge/LLM-Groq-orange)
![Status](https://img.shields.io/badge/Project-Active-brightgreen)
### Frontend
![React](https://img.shields.io/badge/Library-React-blue?logo=react)
![Redux](https://img.shields.io/badge/State-Redux_Toolkit-purple?logo=redux)
![React Redux](https://img.shields.io/badge/State_Management-React_Redux-purple)
![React Router](https://img.shields.io/badge/Routing-React_Router-red?logo=reactrouter)
![Axios](https://img.shields.io/badge/API-Axios-green)
![CSS](https://img.shields.io/badge/Style-CSS-blue?logo=css3)
![Status](https://img.shields.io/badge/Project-Active-brightgreen)

### Photos
Free photos from [Unsplash](https://unsplash.com/license). The [frontend README](https://github.com/AnkitDimri4/ai-first-hcp-interaction-crm/blob/main/frontend/README.md#photos) names the photographers.

---

### Project Info

- **Project:** AI-First HCP Interaction CRM 
- **Organization:** AIVOA  
- **Year:** 2026

---
---

<div align="center">
Built with ❤️ by <span>Ankit Dimri</span>
</div>

---
