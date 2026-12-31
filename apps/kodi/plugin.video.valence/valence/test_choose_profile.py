from __future__ import annotations

import json

from valence.choose_profile import choose_profile

TWO = {"profiles": [{"id": "ada", "name": "Ada"}, {"id": "kid", "name": "Kid", "hasPin": True}]}

WAITING = {"profiles": [{"id": "ada", "name": "Ada"}, {"id": "kid", "name": "Kid"}]}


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
    assert valence.asked_for("POST", "/api/profiles/kid/choose")[0].body == {
        "pin": "4321",
        "understands": ["pin", "newPinWithPassword"],
    }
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


def test_asks_for_a_pin_on_the_number_pad_hiding_the_digits(kodi, valence, account):
    kodi.selects.append(1)
    kodi.inputs.append("4321")
    valence.answer("GET", "/api/profiles", (200, TWO))
    valence.answer("POST", "/api/profiles/kid/choose", (200, {}))

    choose_profile(account)

    assert kodi.asked[1] == ("numeric", 0, "screens.householdProfiles.pinForName", True)


def test_gives_a_profile_waiting_for_one_a_new_pin_where_the_server_asks(kodi, valence, account):
    kodi.selects.append(1)
    kodi.inputs.extend(["hunter2", "2468", "2468"])
    valence.answer("GET", "/api/profiles", (200, WAITING))

    def choose(asked):
        if isinstance(asked.body, dict) and "newPin" in asked.body:
            return 200, {}
        return 403, {"error": "This profile needs a PIN.", "needs": "newPinWithPassword"}

    valence.answer("POST", "/api/profiles/kid/choose", choose)

    chosen = choose_profile(account)

    assert chosen is not None
    assert chosen.profile_id == "kid"
    sent = valence.asked_for("POST", "/api/profiles/kid/choose")
    assert sent[-1].body == {
        "password": "hunter2",
        "newPin": "2468",
        "understands": ["pin", "newPinWithPassword"],
    }
    assert [each[2] for each in kodi.asked if each[0] == "numeric"] == [
        "screens.whoIsWatching.newPin",
        "screens.whoIsWatching.typeThePinAgain",
    ]


def test_asks_nothing_more_of_a_refusal_that_wants_no_new_pin(kodi, valence, account):
    kodi.selects.append(1)
    valence.answer("GET", "/api/profiles", (200, WAITING))
    valence.answer(
        "POST", "/api/profiles/kid/choose", (403, {"error": "Not now.", "needs": "newPin"})
    )

    assert choose_profile(account) is None
    assert len(valence.asked_for("POST", "/api/profiles/kid/choose")) == 1
    assert kodi.oks == [("common.whoIsWatching", "Not now.")]
