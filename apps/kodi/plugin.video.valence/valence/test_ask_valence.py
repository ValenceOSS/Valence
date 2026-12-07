from __future__ import annotations

import json
import urllib.parse

from valence.account import Account
from valence.ask_valence import ask_valence


def test_asks_signed_in_and_reads_the_json_answer(valence):
    valence.answer("POST", "/api/things", (201, {"made": True}))
    account = Account(server=valence.address, token="t", profile_id=None, profile_name=None)

    answer = ask_valence(
        valence.address, "POST", "/api/things", account=account, query={"a": "b c"}, body={"x": 1}
    )

    assert (answer.status, answer.body) == (201, {"made": True})
    asked = valence.asked[0]
    assert asked.query == {"a": "b c"}
    assert asked.body == {"x": 1}
    assert asked.headers["authorization"] == "Bearer t"
    assert asked.headers["content-type"] == "application/json"
    assert json.loads(urllib.parse.unquote(asked.headers["x-valence-device"]))["app"] == "kodi"


def test_reads_a_refusal(valence):
    valence.answer("GET", "/api/secret", (403, {"error": "No."}))

    answer = ask_valence(valence.address, "GET", "/api/secret")

    assert (answer.status, answer.body) == (403, {"error": "No."})
    assert "authorization" not in valence.asked[0].headers


def test_says_0_where_the_server_cannot_be_reached():
    answer = ask_valence("http://127.0.0.1:9", "GET", "/api/about", wait_seconds=1)

    assert (answer.status, answer.body) == (0, None)
