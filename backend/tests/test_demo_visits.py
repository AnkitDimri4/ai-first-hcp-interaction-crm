"""Only a public demo may start with made-up visits. Every other server must keep what is saved."""

from datetime import date, timedelta

import pytest

from app.main import prepare_database
from app.models.interaction import Interaction


@pytest.fixture
def saved(db):
    """What is in the table, from the first row to the last. It starts with one real visit."""
    db.add(Interaction(hcp_name="Dr Smith", date="2026-12-31"))
    db.commit()

    def read():
        db.expire_all()
        return db.query(Interaction).order_by(Interaction.id).all()

    return read


@pytest.mark.parametrize("setting", [None, "", "false", "0"])
def test_a_start_keeps_every_saved_visit(saved, engine, monkeypatch, setting):
    if setting is None:
        monkeypatch.delenv("RESET_TO_DEMO_DATA")
    else:
        monkeypatch.setenv("RESET_TO_DEMO_DATA", setting)

    prepare_database(engine)

    assert [row.hcp_name for row in saved()] == ["Dr Smith"]


def test_a_start_of_the_public_demo_replaces_them(saved, engine, monkeypatch):
    monkeypatch.setenv("RESET_TO_DEMO_DATA", "true")
    prepare_database(engine)
    prepare_database(engine)  # the free server starts again after every sleep

    visits = saved()
    yesterday = date.today() - timedelta(days=1)
    assert [row.id for row in visits] == list(range(1, 20))  # the numbers start at 1 again
    assert "Dr Smith" not in {row.hcp_name for row in visits}
    assert visits[-1].date == yesterday.isoformat()
    assert visits[-1].materials_shared == ["Hindi leaflets"]


def test_the_next_visit_gets_the_next_number(saved, engine, db, chat, monkeypatch):
    monkeypatch.setenv("RESET_TO_DEMO_DATA", "true")
    prepare_database(engine)

    answer = chat("I met Dr Smith", [("log_interaction", {"user_text": "x"}), "Done."], {"hcp_name": "Dr Smith"}).json()

    assert "Interaction #20 logged: Dr Smith" in answer["reply"]
