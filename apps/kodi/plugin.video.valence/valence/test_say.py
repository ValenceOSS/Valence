from __future__ import annotations

import json

import pytest

from valence import say as said
from valence.say import say


@pytest.fixture(autouse=True)
def _forget_numbers():
    said._numbers.clear()
    yield
    said._numbers.clear()


def test_says_a_string_in_kodis_language_with_its_gaps_filled(kodi):
    (kodi.addon / "resources" / "strings.json").write_text(
        json.dumps({"kodi.profiles.nameWithAPin": 30001}), encoding="utf-8"
    )
    kodi.strings[30001] = "{name} (PIN)"

    assert say("kodi.profiles.nameWithAPin", {"name": "Ada"}) == "Ada (PIN)"


def test_says_the_handler_where_kodi_has_no_words_for_it():
    assert say("kodi.signIn.signInToValence") == "kodi.signIn.signInToValence"
