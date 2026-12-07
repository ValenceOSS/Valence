from __future__ import annotations

import json

import pytest

from valence.sign_in import sign_in


@pytest.fixture
def server_with_a_code(kodi, valence):
    kodi.waits_before_abort = 1000
    kodi.inputs.append(valence.address)
    valence.answer("GET", "/api/about", (200, {"version": "1.10.0"}))
    valence.answer(
        "POST",
        "/api/auth/device/code",
        (
            200,
            {
                "device_code": "secret",
                "user_code": "ABCD-EFGH",
                "verification_uri": "http://localhost:8420/device",
                "verification_uri_complete": "http://localhost:8420/device?user_code=ABCD-EFGH",
                "interval": 1,
                "expires_in": 600,
            },
        ),
    )
    return valence


def test_signs_in_once_the_code_is_approved_then_asks_who_is_watching(kodi, server_with_a_code):
    valence = server_with_a_code
    answers = iter([(400, {"error": "authorization_pending"}), (200, {"access_token": "new"})])
    valence.answer("POST", "/api/auth/device/token", lambda asked: next(answers))
    valence.answer("GET", "/api/profiles", (200, {"profiles": [{"id": "ada", "name": "Ada"}]}))
    valence.answer("POST", "/api/profiles/ada/choose", (200, {}))

    sign_in(1, {})

    kept = json.loads((kodi.data / "account.json").read_text(encoding="utf-8"))
    assert (kept["token"], kept["profileId"]) == ("new", "ada")
    assert len(valence.asked_for("POST", "/api/auth/device/token")) == 2
    assert valence.asked_for("POST", "/api/auth/device/token")[0].body["device_code"] == "secret"
    assert kodi.builtins == ["Container.Refresh"]
    assert not list(kodi.data.glob("sign-in-*.png"))


def test_says_so_when_the_sign_in_is_declined(kodi, server_with_a_code):
    server_with_a_code.answer("POST", "/api/auth/device/token", (400, {"error": "access_denied"}))

    sign_in(1, {})

    assert kodi.oks == [("kodi.signIn.signInToValence", "kodi.signIn.signInWasDeclined")]
    assert not (kodi.data / "account.json").exists()


def test_says_so_where_there_is_no_valence_at_the_address(kodi, valence):
    kodi.inputs.append(valence.address)
    valence.answer("GET", "/api/about", (200, {"name": "something else"}))

    sign_in(1, {})

    assert kodi.oks == [("kodi.signIn.signInToValence", "kodi.signIn.noValenceServerThere")]


def test_stops_where_no_address_was_typed(kodi, valence):
    kodi.inputs.append("http://")

    sign_in(1, {})

    assert valence.asked == []
    assert kodi.oks == []
