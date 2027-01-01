from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.db.database import SessionLocal
from app.models.interaction import Interaction
from groq import Groq
import os
import json
import re
import threading
from dotenv import load_dotenv
from datetime import date

load_dotenv()

router = APIRouter()

# -------------------------
# DB Dependency
# -------------------------
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# -------------------------
# Request Models
# -------------------------
class Prompt(BaseModel):
    prompt: str


class InteractionUpdate(BaseModel):
    id: int
    hcp_name: str | None = None
    interaction_type: str | None = None
    date: str | None = None
    time: str | None = None
    attendees: list[str] | None = None
    topics_discussed: str | None = None
    materials_shared: list[str] | None = None
    sentiment: str | None = None
    follow_up_date: str | None = None
    key_outcomes: str | None = None
    follow_up_actions: str | None = None
    ai_suggested_followups: list[str] | None = None


# -------------------------
# Groq Config
# -------------------------
GROQ_MODEL = os.getenv("GROQ_MODEL", "openai/gpt-oss-120b")

# At the limit of the free plan, Groq says how many seconds to wait. Its client waits and tries again
groq_client = Groq(api_key=os.getenv("GROQ_API_KEY"), timeout=30, max_retries=2)

# One request at a time. Otherwise another visitor's request takes the free place while this one waits for it
groq_turn = threading.Lock()


# -------------------------
# Helper: Compare Names
# -------------------------
def name_words(name: str) -> set[str]:
    """ "Dr. Meera Iyer" -> {"meera", "iyer"}"""
    return set(re.findall(r"\w+", str(name or "").lower())) - {"dr", "doctor", "prof", "professor"}


# -------------------------
# Helper: Extract JSON
# -------------------------
def extract_fields_from_prompt(prompt: str, today: date | None = None, saved_doctor: str = ""):
    today = today or date.today()

    system_prompt = f"""
Today is {today}.
Extract CRM interaction information and return ONLY valid JSON.

Fields:
{{
  "hcp_name": "",
  "interaction_type": "",
  "date": "",
  "time": "",
  "attendees": [],
  "topics_discussed": "",
  "materials_shared": [],
  "sentiment": "",
  "follow_up_date": "",
  "key_outcomes": "",
  "follow_up_actions": "",
  "ai_suggested_followups": []
}}

Rules:
- interaction_type must be: Meeting, Call, Email, Conference
- sentiment must be: Positive, Neutral, Negative
- Convert natural language dates:
  - "today" -> today's date in YYYY-MM-DD
  - "tomorrow" -> tomorrow's date
  - "25 March" -> YYYY-MM-DD in the correct year
- Convert time like:
  - "3 PM" -> 15:00
- attendees should be a list of the other people who were there, without the doctor in hcp_name
- materials_shared should be a list
- key_outcomes: brief summary of key outcomes or agreements
- follow_up_actions: concrete next steps as one string
- ai_suggested_followups: array of 2–5 follow-up suggestions
- Return ONLY JSON with no extra text
"""

    with groq_turn:
        answer = groq_client.chat.completions.create(
            model=GROQ_MODEL,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": prompt},
            ],
            temperature=0.2,
        )

    content = answer.choices[0].message.content

    try:
        json_match = re.search(r"\{.*\}", content, re.DOTALL)
        parsed = json.loads(json_match.group()) if json_match else {}
    except Exception:
        parsed = {}

    parsed.setdefault("hcp_name", "")
    parsed.setdefault("interaction_type", "")
    parsed.setdefault("date", None)
    parsed.setdefault("time", None)
    parsed.setdefault("topics_discussed", "")
    parsed.setdefault("sentiment", "")
    parsed.setdefault("follow_up_date", None)
    parsed.setdefault("key_outcomes", "")
    parsed.setdefault("follow_up_actions", "")
    parsed.setdefault("ai_suggested_followups", [])

    # The model can mix up text and lists. PostgreSQL would save the list "John" as J, o, h, n
    list_fields = ("attendees", "materials_shared", "ai_suggested_followups")

    for field in list_fields:
        value = parsed.get(field) or []
        parsed[field] = value if isinstance(value, list) else [value]

    for field, value in parsed.items():
        if field not in list_fields and isinstance(value, list):
            parsed[field] = ", ".join(map(str, value))

    # The model can still list the doctor, and the page would say "Also present: Dr Khan" about Dr Khan
    doctor = name_words(parsed["hcp_name"] or saved_doctor)
    parsed["attendees"] = [name for name in parsed["attendees"] if not name_words(name) <= doctor]

    return parsed


# -------------------------
# Tool 1: Log Interaction
# -------------------------
@router.post("/log-interaction")
def log_interaction(prompt: Prompt, db: Session = Depends(get_db)):
    extracted = extract_fields_from_prompt(prompt.prompt)

    interaction = Interaction(
        hcp_name=extracted["hcp_name"],
        interaction_type=extracted["interaction_type"],
        date=extracted["date"],
        time=extracted["time"],
        attendees=extracted["attendees"],
        topics_discussed=extracted["topics_discussed"],
        materials_shared=extracted["materials_shared"],
        sentiment=extracted["sentiment"],
        follow_up_date=extracted["follow_up_date"],
        key_outcomes=extracted["key_outcomes"],
        follow_up_actions=extracted["follow_up_actions"],
        ai_suggested_followups=extracted["ai_suggested_followups"],
    )

    db.add(interaction)
    db.commit()
    db.refresh(interaction)

    return interaction


# -------------------------
# Tool 2: Get Interactions
# -------------------------
@router.get("/interactions")
def get_interactions(db: Session = Depends(get_db)):
    return db.query(Interaction).all()


# -------------------------
# Tool 3: Edit Interaction
# -------------------------
@router.put("/edit-interaction")
def edit_interaction(update: InteractionUpdate, db: Session = Depends(get_db)):
    interaction = db.query(Interaction).filter(
        Interaction.id == update.id
    ).first()

    if not interaction:
        raise HTTPException(status_code=404, detail="Interaction not found")

    for field, value in update.dict(exclude_unset=True).items():
        setattr(interaction, field, value)

    db.commit()
    db.refresh(interaction)

    return interaction


# -------------------------
# Tool 4: Add Followup
# -------------------------
@router.put("/add-followup")
def add_followup(update: InteractionUpdate, db: Session = Depends(get_db)):
    interaction = db.query(Interaction).filter(
        Interaction.id == update.id
    ).first()

    if not interaction:
        raise HTTPException(status_code=404, detail="Interaction not found")

    interaction.follow_up_date = update.follow_up_date

    db.commit()
    db.refresh(interaction)

    return {"follow_up_date": interaction.follow_up_date}


# -------------------------
# Tool 5: Update Materials
# -------------------------
@router.put("/update-materials")
def update_materials(update: InteractionUpdate, db: Session = Depends(get_db)):
    interaction = db.query(Interaction).filter(
        Interaction.id == update.id
    ).first()

    if not interaction:
        raise HTTPException(status_code=404, detail="Interaction not found")

    interaction.materials_shared = update.materials_shared or []

    db.commit()
    db.refresh(interaction)

    return {"materials_shared": interaction.materials_shared}
