from __future__ import annotations

from valence.switch_profile import switch_profile


def test_shows_the_new_profiles_libraries_once_chosen(kodi, valence, signed_in):
    valence.answer("GET", "/api/profiles", (200, {"profiles": [{"id": "ada", "name": "Ada"}]}))
    valence.answer("POST", "/api/profiles/ada/choose", (200, {}))

    switch_profile(1, {})

    assert kodi.builtins == ["Container.Refresh"]


def test_leaves_the_page_where_nobody_was_chosen(kodi, valence, signed_in):
    valence.answer("GET", "/api/profiles", (200, {"profiles": []}))

    switch_profile(1, {})

    assert kodi.builtins == []
