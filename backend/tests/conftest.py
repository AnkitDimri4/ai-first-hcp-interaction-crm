"""The tests run the real app, the real graph and the real tools. Only Groq is replaced, by a script.

They use a temporary SQLite file. To use PostgreSQL, like the live server, set TEST_DATABASE_URL
to an empty database.
"""

import json
import os

# Set before the app is imported, so the tests never touch the database or the key in .env
os.environ["DATABASE_URL"] = os.getenv("TEST_DATABASE_URL") or "postgresql://nobody@127.0.0.1:1/none"
os.environ["GROQ_API_KEY"] = "not-a-real-key"
os.environ["RESET_TO_DEMO_DATA"] = ""

import httpx
import pytest
from fastapi.testclient import TestClient
from langchain_core.messages import AIMessage
from sqlalchemy import ARRAY, JSON, create_engine

from app.agent import graph
from app.db import database
from app.db.database import Base, SessionLocal
from app.main import app
from app.models.interaction import Interaction


class StandInModel:
    """Plays a script: a (tool, arguments) pair, a list of such pairs, a final text, or an error."""

    def __init__(self, script):
        self.script = iter(script)
        self.seen = []

    def invoke(self, messages, config=None):
        self.seen.append(messages)
        step = next(self.script)

        if isinstance(step, Exception):
            raise step
        if isinstance(step, str):
            return AIMessage(step)

        calls = step if isinstance(step, list) else [step]
        return AIMessage(
            "",
            tool_calls=[
                {"name": name, "args": args, "id": f"call_{len(self.seen)}_{i}"}
                for i, (name, args) in enumerate(calls)
            ],
        )


@pytest.fixture(scope="session")
def engine(tmp_path_factory):
    if os.getenv("TEST_DATABASE_URL"):
        with SessionLocal() as session:
            if session.query(Interaction).first():
                pytest.exit("TEST_DATABASE_URL has interactions in it. The tests delete them, so use an empty database.")
        return database.engine

    for column in Interaction.__table__.columns:
        if isinstance(column.type, ARRAY):  # SQLite has no arrays
            column.type = JSON()
    return create_engine(f"sqlite:///{tmp_path_factory.mktemp('db')}/test.db")


@pytest.fixture
def db(engine):
    """An empty table for each test."""
    SessionLocal.configure(bind=engine)
    Base.metadata.create_all(engine)
    with SessionLocal() as session:
        yield session
    Base.metadata.drop_all(engine)


@pytest.fixture
def chat(monkeypatch):
    """Send a message to /agent/chat. `script` is what the model does, `extracted` the fields it finds.

    `send.prompts` is what Groq was asked to read the fields from.
    """

    def send(message, script, extracted=None, **more):
        reply = {"choices": [{"message": {"content": json.dumps(extracted or {})}}]}

        def groq(_, request):
            send.prompts.append(json.loads(request.read())["messages"])
            return httpx.Response(200, json=reply)

        send.prompts = []
        send.model = StandInModel(script)
        monkeypatch.setattr(graph, "llm_with_tools", send.model)
        monkeypatch.setattr(httpx.HTTPTransport, "handle_request", groq)
        return TestClient(app, raise_server_exceptions=False).post("/agent/chat", json={"message": message, **more})

    return send
