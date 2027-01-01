"""What the chat says must match what is in the database."""

from datetime import date
from itertools import repeat

import pytest
from sqlalchemy import create_engine

from app.db.database import SessionLocal
from app.models.interaction import Interaction

FIELDS = [column.name for column in Interaction.__table__.columns if column.name != "id"]

DR_SMITH = {"hcp_name": "Dr Smith", "interaction_type": "Meeting", "date": "2026-12-31", "time": "15:00"}
LOG = ("log_interaction", {"user_text": "I met Dr Smith today at 3 PM"})


def rows(db):
    """The whole table as {id: {field: value}}, read again from the database."""
    db.expire_all()
    return {row.id: {field: getattr(row, field) for field in FIELDS} for row in db.query(Interaction)}


@pytest.fixture
def two_rows(db):
    for name in ("Dr Smith", "Dr Jones"):
        db.add(
            Interaction(
                hcp_name=name,
                interaction_type="Meeting",
                date="2026-12-31",
                time="15:00",
                attendees=["John"],
                topics_discussed="Product X efficiency",
                materials_shared=["brochures"],
                sentiment="Positive",
                follow_up_date="2027-03-25",
                key_outcomes="",
                follow_up_actions="",
                ai_suggested_followups=[],
            )
        )
        db.commit()
    return rows(db)


def test_a_described_meeting_is_saved_exactly_once(db, chat):
    answer = chat("I met Dr Smith today at 3 PM", [LOG, "Done."], DR_SMITH).json()

    [(row_id, row)] = rows(db).items()
    assert {field: row[field] for field in DR_SMITH} == DR_SMITH
    assert f"Interaction #{row_id} logged: Dr Smith, Meeting, 2026-12-31, 15:00" in answer["reply"]
    assert answer["fields"] == row  # the page shows the saved row


def test_text_and_lists_mixed_up_by_the_model_are_saved_properly(db, chat):
    chat("I met Dr Smith and John", [LOG, "Done."], {"attendees": "John", "follow_up_actions": ["call", "send data"]})

    [row] = rows(db).values()
    assert row["attendees"] == ["John"]
    assert row["follow_up_actions"] == "call, send data"


@pytest.mark.parametrize(
    "doctor, attendees, others",
    [
        ("Dr John", ["John"], []),  # the first three are real answers of the model
        ("Dr Khan", ["Dr Khan"], []),
        ("Dr. Meera Iyer", ["Dr. Meera Iyer", "Dr. Kabir Nair"], ["Dr. Kabir Nair"]),
        ("Dr Meera Iyer", ["Dr. Iyer"], []),
        ("Dr Smith", ["Nurse Smith", "Jane Smith"], ["Nurse Smith", "Jane Smith"]),
    ],
)
def test_the_doctor_is_not_an_attendee_too(db, chat, doctor, attendees, others):
    """The page lists the attendees as "Also present"."""
    chat("I met a doctor", [LOG, "Done."], {"hcp_name": doctor, "attendees": attendees})

    [row] = rows(db).values()
    assert row["attendees"] == others


@pytest.mark.parametrize(
    "extracted, doctor, others",
    [
        ({"attendees": ["Dr Jones", "John", "Nurse Anita"]}, "Dr Jones", ["John", "Nurse Anita"]),
        ({"hcp_name": "Dr Rao", "attendees": ["Dr Rao", "Dr Jones"]}, "Dr Rao", ["Dr Jones"]),
    ],
)
def test_an_edit_does_not_add_the_doctor_either(db, chat, two_rows, extracted, doctor, others):
    """An edit has only what changes, so the doctor is often named in the saved row alone."""
    chat("Change it", [("edit_interaction", {"instruction": "x", "interaction_id": "latest"}), "Done."], extracted)

    *_, row = rows(db).values()
    assert (row["hcp_name"], row["attendees"]) == (doctor, others)


@pytest.mark.parametrize(
    "call, extracted, expected",
    [
        (
            ("edit_interaction", {"instruction": "change the time to 4 PM"}),
            {"time": "16:00", "sentiment": "", "attendees": []},
            {"time": "16:00"},
        ),
        (("add_followup", {"follow_up_date": "2027-01-04"}), None, {"follow_up_date": "2027-01-04"}),
        (("update_materials", {"materials": ["PDF"]}), None, {"materials_shared": ["brochures", "PDF"]}),
        (("update_materials", {"materials": ["PDF"], "replace": True}), None, {"materials_shared": ["PDF"]}),
    ],
)
@pytest.mark.parametrize("which, position", [("latest", -1), ("first", 0)])
def test_a_change_touches_only_the_right_row_and_field(
    db, chat, two_rows, call, extracted, expected, which, position
):
    row_id = list(two_rows)[position]
    name, args = call
    args = {**args, "interaction_id": "latest" if which == "latest" else row_id}

    answer = chat("Change it", [(name, args), "Done."], extracted).json()

    two_rows[row_id].update(expected)
    assert rows(db) == two_rows
    assert f"Interaction #{row_id} updated" in answer["reply"]
    assert answer["fields"] == two_rows[row_id]


def test_an_edit_shows_the_model_the_saved_row(db, chat, two_rows, monkeypatch):
    """Without it, "we also discussed pricing" would replace the old topics."""
    from app.routes import tools

    prompts = []
    monkeypatch.setattr(tools, "extract_fields_from_prompt", lambda prompt, *_, **__: prompts.append(prompt) or {})
    chat("We also discussed pricing", [("edit_interaction", {"instruction": "x", "interaction_id": "latest"}), "?"])

    assert "Product X efficiency" in prompts[0]


def test_tools_asked_for_together_run_in_order(db, chat, two_rows):
    """ "latest" must be the row that was just logged, not the one before it."""
    follow_up = ("add_followup", {"interaction_id": "latest", "follow_up_date": "2027-01-04"})
    chat("I met Dr Smith, follow up on Monday", [[LOG, follow_up], "Done."], DR_SMITH)

    *old, new = rows(db).values()
    assert old == list(two_rows.values())
    assert new["follow_up_date"] == "2027-01-04"


def test_the_model_knows_the_date(db, chat):
    chat("Move the follow-up to next Monday", ["Which one?"])

    assert date.today().isoformat() in chat.model.seen[0][0].content


@pytest.mark.parametrize("call", [LOG, ("edit_interaction", {"instruction": "It was today", "interaction_id": "latest"})])
def test_today_is_the_day_of_the_visitor_not_of_the_server(db, chat, two_rows, call):
    """In India it is already tomorrow for five and a half hours, while a server with UTC still has yesterday."""
    chat("I met Dr Smith today", [call, "Done."], DR_SMITH, today="2031-05-02")

    assert "Today is Friday, 2031-05-02" in chat.model.seen[0][0].content
    [[system, _]] = chat.prompts
    assert "Today is 2031-05-02" in system["content"]


def test_a_question_saves_nothing_and_leaves_the_form_alone(db, chat, two_rows):
    answer = chat("Show me the last 2", [("get_interactions", {"limit": 2}), "Dr Jones and Dr Smith."]).json()

    assert "Dr Jones" in chat.model.seen[1][-1].content  # the tool's result went back to the model
    assert answer["reply"].startswith("Dr Jones and Dr Smith.")
    assert "Nothing was saved" in answer["reply"]
    assert answer["fields"] == {}
    assert rows(db) == two_rows


@pytest.mark.parametrize(
    "call, words",
    [
        (("get_interactions", {"limit": 3}), "You have one interaction."),
        (("add_followup", {"interaction_id": 99, "follow_up_date": "2027-01-04"}), "There is no number 99."),
    ],
)
def test_a_save_does_not_hide_the_rest_of_the_answer(db, chat, call, words):
    reply = chat("I met Dr Smith today at 3 PM. Also ...", [LOG, call, words], DR_SMITH).json()["reply"]

    assert "logged: Dr Smith" in reply
    assert words in reply


def test_the_model_cannot_claim_a_save_that_did_not_happen(db, chat):
    answer = chat("I met Dr Smith today at 3 PM", ["I have logged your meeting."]).json()

    assert rows(db) == {}
    assert "Nothing was saved" in answer["reply"]


@pytest.mark.parametrize(
    "call",
    [
        ("log_interaction", {"user_text": "hello"}),  # no details in the text
        ("edit_interaction", {"instruction": "x", "interaction_id": "latest"}),  # nothing to change
        ("add_followup", {"interaction_id": 99, "follow_up_date": "2027-01-04"}),  # no such row
        ("add_followup", {"interaction_id": "the last one", "follow_up_date": "2027-01-04"}),
        ("add_followup", {"interaction_id": "latest"}),  # the date is missing
    ],
)
def test_a_bad_tool_call_saves_nothing_and_says_so(db, chat, two_rows, call):
    response = chat("Do something odd", [call, "Sorry, that did not work."])

    assert response.status_code == 200
    assert "Nothing was saved" in response.json()["reply"]
    assert rows(db) == two_rows


@pytest.mark.parametrize("last_step", ["Sorry, I could not save it.", RuntimeError("rate limit")])
def test_without_a_database_the_form_is_filled_but_the_chat_says_nothing_was_saved(chat, last_step):
    SessionLocal.configure(bind=create_engine("postgresql+psycopg2://nobody@127.0.0.1:1/none"))
    response = chat("I met Dr Smith today at 3 PM", [LOG, last_step], DR_SMITH)

    assert response.status_code == 200
    assert "Nothing was saved" in response.json()["reply"]
    assert "logged" not in response.json()["reply"]
    assert response.json()["fields"]["hcp_name"] == "Dr Smith"


def test_a_save_is_reported_even_if_the_model_fails_after_it(db, chat):
    """An error here would make the user send the same meeting again."""
    response = chat("I met Dr Smith today at 3 PM", [LOG, RuntimeError("rate limit")], DR_SMITH)

    assert response.status_code == 200
    assert "logged: Dr Smith" in response.json()["reply"]
    assert len(rows(db)) == 1


def test_a_model_that_never_stops_is_stopped(db, chat):
    chat("I met Dr Smith today at 3 PM", repeat(LOG), DR_SMITH)

    assert 1 <= len(rows(db)) <= 5
