
---

> # AI-First HCP Interaction CRM – Backend

This repository contains the **FastAPI** backend for the **AI-First HCP Interaction CRM**, an intelligent Customer Relationship Management system designed for Life Sciences field representatives to log and manage interactions with Healthcare Professionals (HCPs).

The system follows an **AI-First workflow**, where the user does **not fill in a form**. Instead, the user communicates with an **AI assistant**, which extracts information from natural language and saves it as a CRM record.

> This project was developed as part of the Python Developer Internship assessment at **AIVOA**.
<img width="403" height="461" alt="image" src="https://github.com/user-attachments/assets/dc1d6967-39ae-4dd2-a7a7-5dcf718f35a4" />


## Tech Stack

- FastAPI (API)
- LangGraph + LangChain (AI agent + tools)
- Groq LLM – `openai/gpt-oss-120b` (set `GROQ_MODEL` to use another)
- PostgreSQL + SQLAlchemy
- Python 3.10+

> Note: Groq shut down `gemma2-9b-it` and later `llama-3.3-70b-versatile` (16 August 2026), so the default is now `openai/gpt-oss-120b`.

> Additionally, during testing the smaller models did not reliably extract the required structured CRM fields such as: Key Outcomes / Agreements, Follow-up Actions, AI Suggested Follow-ups

## Architecture

High-level flow:

1. Frontend sends user message to `POST /agent/chat`.
2. LangGraph agent (Groq LLM + tools) decides which tool to call:
   - `log_interaction`
   - `edit_interaction`
   - `get_interactions`
   - `add_followup`
   - `update_materials`
3. Tools read/write the `hcp_interactions` table in PostgreSQL.
4. Backend returns a `reply` for the chat and `fields` for the React page:
   - `reply` lists what the tools really saved. If they saved nothing, it is the model's answer and a line that says so.
   - `fields` is the saved row. The page uses it to find and open the record. It is `{}` when there is nothing new to show.

Main backend layout:

```bash
backend/
├── app/
│   ├── agent/        # LangGraph agent (graph.py)
│   ├── db/           # DB engine/session (database.py)
│   ├── models/       # SQLAlchemy models (interaction.py)
│   ├── routes/       # Tool helpers (tools.py)
│   ├── demo_visits.py  # Made-up visits for a public demo
│   └── main.py       # FastAPI app + /agent/chat
├── tests/            # Tests for /agent/chat, the tools and the demo visits
├── requirements.txt
├── requirements-dev.txt  # requirements.txt + what the tests need
└── README.md
```

## Key Features (Tools)

- **log_interaction** – Create a new interaction from a free-text prompt (extracts HCP, date, time, topics, materials, sentiment, follow-up).
- **edit_interaction** – Update only the fields mentioned (e.g. “Change HCP name to Dr John and sentiment to negative”).
- **get_interactions** – Fetch recent interactions and return a text summary for the assistant response.
- **add_followup** – Set or move follow-up dates (supports “latest” interaction).
- **update_materials** – Add to `materials_shared` of a given interaction, or replace the list when the user gives a complete new one.

Example prompt:

> I met Dr Smith today at 3 PM to discuss Product X efficiency. John from marketing also attended, I shared brochures, the response was positive, and we will follow up on 25 March.

The backend + agent extract all fields and store a complete `hcp_interactions` row, and the page opens it.

## Setup

### 1. Virtualenv & Dependencies

```bash
cd backend
python -m venv venv

# Windows
venv\Scripts\activate
# macOS / Linux
source venv/bin/activate

pip install -r requirements.txt
```

`requirements.txt` (minimal):

```txt
fastapi==0.168.4
groq==1.7.0
langchain==1.7.1
langchain-core==1.9.6
langchain-groq==1.2.1
langgraph==1.3.6
psycopg2-binary==2.9.13
pydantic==2.14.4
python-dotenv==1.2.4
SQLAlchemy==2.1.10
uvicorn==0.58.0
```

Do **not** commit `venv/`; only commit `requirements.txt`.

### 2. Environment Variables

Create `backend/.env` (not committed):

```env
GROQ_API_KEY=your_groq_api_key
DATABASE_URL=postgresql://user:password@localhost:5432/hcp_crm
```

You can add a safe `backend/.env.example` with placeholder values.

For a public demo, add `RESET_TO_DEMO_DATA=true`. Every time the server starts, it **deletes all interactions** and saves 19 made-up visits with 9 doctors. Their dates count from today, so the demo never looks old, and what visitors typed in does not stay. Leave it out everywhere else.

> Note: Render deletes a free PostgreSQL database about six weeks after it was created (30 days, then 14 days of grace). Without a database the assistant still answers, but nothing can be saved and `GET /tools/interactions` returns 500. For a live server, use a free plan without a time limit, such as Neon.

> Note: Groq's free plan takes 10 requests a minute, and a message needs about three. At that limit, the server waits as long as Groq asks for and then goes on, one request after the other. So the answer takes longer, but it does not fail. There is also a limit for the whole day. When that is reached, the chat says so.

### 3. Run the Server

```bash
uvicorn app.main:app --reload
```

- API: `http://localhost:8000`
- Docs: `http://localhost:8000/docs`

Main endpoints:

- `POST /agent/chat` – AI assistant entrypoint (used by frontend). Takes `message` and `today`, the date where the user is
- Tool routes (internal use by agent, optional to call directly):
  - `POST /tools/log-interaction`
  - `PUT  /tools/edit-interaction`
  - `GET  /tools/interactions`
  - `PUT  /tools/add-followup`
  - `PUT  /tools/update-materials`

### 4. Run the Tests

```bash
pip install -r requirements-dev.txt
pytest
```

The tests run the real app and tools with a stand-in for the Groq model, so they need no API key. They use a temporary SQLite file. To run them on PostgreSQL, like the live server, set `TEST_DATABASE_URL` to an **empty** database.


---


---

## Author

**Ankit Dimri**  
Full-Stack & AI Developer 
📍 Dehradun, India  

[![GitHub](https://img.shields.io/badge/GitHub-AnkitDimri4-black?logo=github)](https://github.com/AnkitDimri4)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-Ankit%20Dimri-blue?logo=linkedin)](https://linkedin.com/in/ankit-dimri-a6ab98263)
[![LeetCode](https://img.shields.io/badge/LeetCode-Profile-orange?logo=leetcode)](https://leetcode.com/u/user4612MW/)

### Technologies Used in This Project

![Python](https://img.shields.io/badge/Language-Python-blue?logo=python)
![FastAPI](https://img.shields.io/badge/Framework-FastAPI-green?logo=fastapi)
![PostgreSQL](https://img.shields.io/badge/Database-PostgreSQL-blue?logo=postgresql)
![SQLAlchemy](https://img.shields.io/badge/ORM-SQLAlchemy-red)
![LangGraph](https://img.shields.io/badge/AI-LangGraph-purple)
![LangChain](https://img.shields.io/badge/AI-LangChain-black)
![Groq](https://img.shields.io/badge/LLM-Groq-orange)
![Status](https://img.shields.io/badge/Project-Active-brightgreen)

---

### Project Info

- **Project:** AI-First HCP Interaction CRM – Backend  
- **Purpose:** Python Developer Internship Assessment  
- **Organization:** AIVOA  
- **Year:** 2026

---

<div align="center">
Built with ❤️ by <b>Ankit Dimri</b>
</div>

---
