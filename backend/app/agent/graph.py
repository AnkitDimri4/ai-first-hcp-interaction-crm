
from langgraph.graph import StateGraph, END
from langgraph.graph.message import add_messages
from langgraph.prebuilt import ToolNode

from langchain_core.messages import AnyMessage, SystemMessage
from langchain_core.tools import ToolException, tool
from langchain_core.runnables import RunnableConfig
from langchain_groq import ChatGroq

from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session
from app.db.database import SessionLocal
from app.models.interaction import Interaction
from app.routes.tools import groq_turn

import json
import os
from typing import Annotated, TypedDict


# ---------------- LLM ----------------

GROQ_API_KEY = os.getenv("GROQ_API_KEY")
GROQ_MODEL = os.getenv("GROQ_MODEL", "openai/gpt-oss-120b")

llm = ChatGroq(
    api_key=GROQ_API_KEY,
    model_name=GROQ_MODEL,
    temperature=0.2,
)


# ---------------- SYSTEM PROMPT ----------------

system_instructions = """
You are an AI CRM assistant for HCP interactions.

You have these tools:
- log_interaction: when the user describes a new meeting/call/email, extract fields and log a new interaction.
- edit_interaction: when the user corrects or changes details of an existing interaction.
- get_interactions: when the user asks to see or summarize past interactions.
- add_followup: when the user changes or adds a follow-up date.
- update_materials: when the user says they shared additional materials.

When you call get_interactions, read the `summary` returned by the tool
and include that summary in your answer to the user.

To change the most recent interaction with edit_interaction, add_followup or update_materials,
use interaction_id="latest".

Always choose the most appropriate tool based on the user's message.
Say that something was saved only if a tool result says so.
Answer in short plain text, without Markdown.
"""


# ---------------- DB HELPERS ----------------

FIELDS = [column.name for column in Interaction.__table__.columns if column.name != "id"]


def find_interaction(db: Session, interaction_id: int | str) -> Interaction:

    query = db.query(Interaction)

    if str(interaction_id).lower() == "latest":
        interaction = query.order_by(Interaction.id.desc()).first()

    elif str(interaction_id).isdecimal():
        interaction = query.filter(Interaction.id == int(interaction_id)).first()

    else:
        raise ToolException('interaction_id must be a number or "latest"')

    if not interaction:
        raise ToolException("Interaction not found")

    return interaction


def get_row(interaction: Interaction) -> dict:
    return {field: getattr(interaction, field) for field in FIELDS}


def save(db: Session, interaction: Interaction, action: str, changed: list[str]):
    """Save the row and return two results: one for the model and one for /agent/chat."""

    # Read the row back before the commit. A failure after it would look as if nothing was saved
    db.flush()
    db.refresh(interaction)

    row = get_row(interaction)
    interaction_id = interaction.id

    db.commit()

    return (
        {"message": f"Interaction {action}", "interaction_id": interaction_id, "saved": row},
        {"id": interaction_id, "action": action, "changed": changed, "row": row},
    )


def update(db: Session, interaction: Interaction, values: dict):

    changed = [field for field in values if values[field] != getattr(interaction, field)]

    if not changed:
        raise ToolException("No change was needed or found, so the interaction stays as it is")

    for field in changed:
        setattr(interaction, field, values[field])

    return save(db, interaction, "updated", changed)


def explain_tool_error(error: Exception) -> str:
    """Turn a failed tool call into text, so the model can try again or tell the user."""

    if isinstance(error, ToolException):
        return str(error)

    # These errors can hold host names, so the details stay in the server log
    print(f"Tool failed: {error!r}")

    return "Nothing was saved, because the database or the AI service did not work"


# ---------------- TOOLS ----------------

@tool("log_interaction", response_format="content_and_artifact")
def log_interaction_tool(user_text: str, config: RunnableConfig):
    """Create a new interaction. user_text is what the user wrote about it, word for word."""

    from app.routes.tools import extract_fields_from_prompt

    extracted = extract_fields_from_prompt(user_text, config["configurable"]["today"])
    row = {field: extracted[field] for field in FIELDS}

    if not any(row.values()):
        raise ToolException("Nothing was saved, because the text has no interaction details")

    try:
        with SessionLocal() as db:
            interaction = Interaction(**row)
            db.add(interaction)
            return save(db, interaction, "logged", FIELDS)

    except SQLAlchemyError as err:
        # No id means not saved
        return explain_tool_error(err), {"id": None, "row": row}


@tool("edit_interaction", response_format="content_and_artifact")
def edit_interaction_tool(instruction: str, interaction_id: int | str, config: RunnableConfig):
    """Edit an existing interaction."""

    from app.routes.tools import extract_fields_from_prompt

    with SessionLocal() as db:

        interaction = find_interaction(db, interaction_id)

        # The saved row is in the prompt so that "we also discussed pricing" adds to the topics
        extracted = extract_fields_from_prompt(
            f"This interaction is already saved:\n{json.dumps(get_row(interaction), ensure_ascii=False)}\n\n"
            f"The user wants to change it: {instruction}\n\n"
            "Return only the fields that change, each with its complete new value: "
            "when something is added, keep what is already there. Leave every other field empty.",
            config["configurable"]["today"],
            saved_doctor=interaction.hcp_name,
        )

        return update(db, interaction, {field: extracted[field] for field in FIELDS if extracted[field]})


@tool("get_interactions")
def get_interactions_tool(limit: int | str = 5) -> dict:
    """Return recent interactions."""

    try:
        if isinstance(limit, str):
            limit = int(limit)
    except ValueError:
        limit = 5

    with SessionLocal() as db:

        rows = (
            db.query(Interaction)
            .order_by(Interaction.id.desc())
            .limit(limit)
            .all()
        )

    interactions = []

    for r in rows:
        interactions.append(
            {
                "id": r.id,
                "hcp_name": r.hcp_name,
                "date": r.date,
                "topics_discussed": r.topics_discussed,
                "sentiment": r.sentiment,
            }
        )

    if not interactions:
        summary = "No recent interactions found."

    else:
        lines = []

        for r in interactions:
            lines.append(
                f"- {r['date']}: {r['hcp_name']} ({r['sentiment']}) – {r['topics_discussed']}"
            )

        summary = "Here are your recent interactions:\n" + "\n".join(lines)

    return {
        "interactions": interactions,
        "summary": summary,
    }


@tool("add_followup", response_format="content_and_artifact")
def add_followup_tool(interaction_id: int | str, follow_up_date: str):
    """Set or move the follow-up date. Write the date as YYYY-MM-DD."""

    with SessionLocal() as db:

        interaction = find_interaction(db, interaction_id)

        return update(db, interaction, {"follow_up_date": follow_up_date})


@tool("update_materials", response_format="content_and_artifact")
def update_materials_tool(interaction_id: int | str, materials: list[str], replace: bool = False):
    """Add materials to the ones already shared. Use replace=true only if the user gives the complete new list."""

    with SessionLocal() as db:

        interaction = find_interaction(db, interaction_id)

        if not replace:
            old = interaction.materials_shared or []
            materials = old + [material for material in materials if material not in old]

        return update(db, interaction, {"materials_shared": materials})


# ---------------- TOOL LIST ----------------

tools = [
    log_interaction_tool,
    edit_interaction_tool,
    get_interactions_tool,
    add_followup_tool,
    update_materials_tool,
]

tool_node = ToolNode(tools, handle_tool_errors=explain_tool_error)

llm_with_tools = llm.bind_tools(tools)


# ---------------- AGENT STATE ----------------

class AgentState(TypedDict):
    messages: Annotated[list[AnyMessage], add_messages]


# ---------------- AGENT NODE ----------------

def agent_node(state: AgentState, config: RunnableConfig):

    today = config["configurable"]["today"].strftime("%A, %Y-%m-%d")

    messages = [
        SystemMessage(f"Today is {today}.\n{system_instructions}"),
        *state["messages"],
    ]

    with groq_turn:
        response = llm_with_tools.invoke(messages, config=config)

    # Keep the message object: route_tools and ToolNode read its tool_calls, and a dict has none
    return {"messages": [response]}


# ---------------- GRAPH ----------------

graph = StateGraph(AgentState)

graph.add_node("agent", agent_node)
graph.add_node("tools", tool_node)

graph.set_entry_point("agent")


def route_tools(state: AgentState):

    last_message = state["messages"][-1]

    if hasattr(last_message, "tool_calls") and last_message.tool_calls:
        return "tools"

    return END


graph.add_conditional_edges(
    "agent",
    route_tools,
)

graph.add_edge("tools", "agent")

compiled_graph = graph.compile()