import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy.exc import SQLAlchemyError

from app.db.database import Base, engine
from app.routes import tools as legacy_tools
from app.agent.graph import compiled_graph


app = FastAPI()

# Environment detection
ENV = os.getenv("ENV", "dev")

# CORS configuration
if ENV == "prod":
    origins = ["*"]
else:
    origins = ["http://localhost:3000"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Create database tables. Without a database the form filling still works, so say so and carry on
try:
    Base.metadata.create_all(bind=engine)
except SQLAlchemyError as err:
    print(f"Database not reachable, interactions can't be saved: {type(err).__name__}")

# Include existing tools routes
app.include_router(legacy_tools.router, prefix="/tools")


@app.get("/")
def health_check():
    return {"status": "AI CRM backend running"}


# Request schema
class ChatRequest(BaseModel):
    message: str


# One tool at a time, so "latest" can mean the row that was logged just before.
# 11 steps are 5 tool calls (2 steps each) and the answer. The default is 10,007
AGENT_CONFIG = {"max_concurrency": 1, "recursion_limit": 11}


def describe(saved: dict) -> str:
    """One line for the chat about a row that is in the database."""

    row = saved["row"]

    if saved["action"] == "logged":
        details = ", ".join(row[field] for field in ("hcp_name", "interaction_type", "date", "time") if row[field])

    else:
        changes = []

        for field in saved["changed"]:
            name = field.replace("_", " ").replace("hcp", "HCP")
            value = ", ".join(row[field]) if isinstance(row[field], list) else row[field]
            changes.append(f"{name} is now {value or 'empty'}")

        details = "; ".join(changes)

    return f"✅ Interaction #{saved['id']} {saved['action']}: {details}"


# Not async: the agent waits for the model and the database, and would block every other request
@app.post("/agent/chat")
def agent_chat(body: ChatRequest):

    messages = []
    results = []

    try:
        # Send message to LangGraph agent
        for state in compiled_graph.stream(
            {"messages": [{"role": "user", "content": body.message}]},
            AGENT_CONFIG,
            stream_mode="values",
        ):
            messages = state["messages"]
            results = [m.artifact for m in messages if getattr(m, "artifact", None)]

    except Exception as err:
        # The model can fail after a tool has saved a row. Then say what was saved, or the user sends it again
        if not results:
            raise

        print(f"The agent stopped early: {err!r}")

    saved = [result for result in results if result["id"]]

    # The chat goes by what the tools saved, not by what the model says
    if saved:
        reply_text = "\n".join([*map(describe, saved), "The form shows the saved record."])

        # The model's words are only needed for the rest: an answer, or a tool that failed
        if len(saved) < sum(m.type == "tool" for m in messages) and messages[-1].type == "ai":
            reply_text = f"{reply_text}\n\n{messages[-1].text}".strip()
    else:
        reply_text = f"{messages[-1].text}\n\nℹ️ Nothing was saved or changed.".strip()

    # Without a database there is no saved row, but the form can still show what the AI understood
    shown = saved or results

    return {
        "reply": reply_text,
        "fields": shown[-1]["row"] if shown else {},
    }
