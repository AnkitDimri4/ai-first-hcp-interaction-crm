"""The free plan of Groq has a limit for a minute and one for a day. A message needs about three requests."""

from itertools import repeat

import httpx
import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.models.interaction import Interaction
from app.routes.tools import groq_turn


def too_many_requests(seconds):
    return httpx.Response(429, headers={"retry-after": str(seconds)}, json={"error": {"message": "Rate limit reached"}})


def answer(content, **message):
    message = {"role": "assistant", "content": content, **message}
    return httpx.Response(200, json={"choices": [{"index": 0, "message": message, "finish_reason": "stop"}]})


@pytest.fixture
def send(monkeypatch):
    """Send a message to /agent/chat. `replies` is what Groq sends back, `send.waits` how many seconds the app waits.

    The agent, the tools and Groq's client are the real ones.
    """

    def send(message, replies):
        def wait(seconds):
            send.waits.append(seconds)
            send.turns.append(groq_turn.locked())

        replies = iter(replies)
        send.waits = []
        send.turns = []
        monkeypatch.setattr(httpx.HTTPTransport, "handle_request", lambda *_: next(replies))
        monkeypatch.setattr("time.sleep", wait)
        return TestClient(app, raise_server_exceptions=False).post("/agent/chat", json={"message": message})

    return send


def test_at_the_limit_of_a_minute_every_request_waits_as_long_as_groq_asks_for(db, send):
    log = {"name": "log_interaction", "arguments": '{"user_text": "I met Dr Khan"}'}
    response = send(
        "I met Dr Khan",
        [
            too_many_requests(6),
            answer("", tool_calls=[{"id": "call_1", "type": "function", "function": log}]),
            too_many_requests(7),
            answer('{"hcp_name": "Dr Khan"}'),
            too_many_requests(8),
            answer("Done."),
        ],
    )

    assert "logged: Dr Khan" in response.json()["reply"]
    assert db.query(Interaction).count() == 1
    assert send.waits == [6, 7, 8]
    assert all(send.turns)  # or another visitor takes the free place first, again and again


def test_at_the_limit_of_a_day_the_chat_says_so_and_does_not_wait(db, send):
    response = send("I met Dr Khan", (too_many_requests(864) for _ in repeat(None)))

    assert response.status_code == 200
    assert "free AI plan" in response.json()["reply"]
    assert "Nothing was saved" in response.json()["reply"]
    assert response.json()["fields"] == {}
    assert sum(send.waits) < 10
