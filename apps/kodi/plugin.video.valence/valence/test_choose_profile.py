from __future__ import annotations

import json

from valence.choose_profile import choose_profile

TWO = {"profiles": [{"id": "ada", "name": "Ada"}, {"id": "kid", "name": "Kid", "hasPin": True}]}


def test_takes_the_only_profile_without_asking(kodi, valence, account):
    valence.answer("GET", "/api/profiles", (200, {"profiles": [{"id": "ada", "name": "Ada"}]}))
    valence.answer("POST", "/api/profiles/ada/choose", (200, {}))

    chosen = choose_profile(account)

    assert chosen is not None
    assert chosen.profile_name == "Ada"
    assert kodi.asked == []


def test_asks_who_is_watching_and_for_a_pin(kodi, valence, account):
    kodi.selects.append(1)
    kodi.inputs.append("4321")
    valence.answer("GET", "/api/profiles", (200, TWO))
    valence.answer("POST", "/api/profiles/kid/choose", (200, {}))

    chosen = choose_profile(account)

    assert chosen is not None
    assert chosen.profile_id == "kid"
    assert kodi.asked[0] == (
        "select",
        "common.whoIsWatching",
        ["Ada", "kodi.profiles.nameWithAPin"],
    )
    assert valence.asked_for("POST", "/api/profiles/kid/choose")[0].body == {"pin": "4321"}
    kept = json.loads((kodi.data / "account.json").read_text(encoding="utf-8"))
    assert kept["profileId"] == "kid"


def test_says_why_a_profile_was_refused(kodi, valence, account):
    kodi.selects.append(1)
    kodi.inputs.append("0000")
    valence.answer("GET", "/api/profiles", (200, TWO))
    valence.answer(
        "POST", "/api/profiles/kid/choose", (403, {"error": "That isn't the right PIN."})
    )

    assert choose_profile(account) is None
    assert kodi.oks == [("common.whoIsWatching", "That isn't the right PIN.")]


def test_chooses_nobody_where_the_person_backs_out(kodi, valence, account):
    valence.answer("GET", "/api/profiles", (200, TWO))

    assert choose_profile(account) is None
    assert not valence.asked_for("POST", "/api/profiles/ada/choose")
