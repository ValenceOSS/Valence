from __future__ import annotations

import json

from valence.show_home import show_home


def test_offers_only_sign_in_before_signing_in(kodi):
    show_home(1, {})

    assert kodi.folder.labels == ["screens.profileGate.signIn"]


def test_lists_the_profiles_libraries_and_ways_in(kodi, valence, signed_in):
    valence.answer(
        "GET",
        "/api/libraries",
        (
            200,
            [
                {"id": "f", "kind": "movies", "name": "Films"},
                {"id": "m", "kind": "music", "name": "Music"},
                {"id": "a", "kind": "anime", "name": "Anime"},
            ],
        ),
    )
    valence.answer("GET", "/api/profiles", (200, {"profiles": [{"id": "ada"}, {"id": "kid"}]}))

    show_home(1, {})

    assert kodi.folder.labels == [
        "common.continueWatching",
        "common.nextUp",
        "Films",
        "Anime",
        "common.search",
        "screens.appShell.switchProfile",
        "common.signOut",
    ]
    assert "go=shows&library=a&kind=anime" in kodi.folder.entries[3][0]


def test_offers_no_switch_to_an_account_with_one_profile(kodi, valence, signed_in):
    valence.answer("GET", "/api/libraries", (200, []))
    valence.answer("GET", "/api/profiles", (200, {"profiles": [{"id": "ada"}]}))

    show_home(1, {})

    assert "screens.appShell.switchProfile" not in kodi.folder.labels


def test_lists_music_from_kodis_music_section(kodi, valence, signed_in):
    valence.answer("GET", "/api/profiles", (200, {"profiles": [{"id": "ada"}]}))

    show_home(1, {"content_type": "audio"})

    assert kodi.folder.labels == [
        "common.albums",
        "common.artists",
        "common.searchMusic",
        "common.signOut",
    ]


def test_offers_sign_in_again_once_the_server_signs_this_kodi_out(kodi, valence, signed_in):
    valence.answer("GET", "/api/libraries", (401, None))

    show_home(1, {})

    assert kodi.folder.labels == ["screens.profileGate.signIn"]


def test_asks_who_is_watching_before_anything_else_where_nobody_has_said(kodi, valence):
    kept = {"server": valence.address, "token": "t", "profileId": None, "profileName": None}
    (kodi.data / "account.json").write_text(json.dumps(kept), encoding="utf-8")

    show_home(1, {})

    assert kodi.folder.labels == ["common.whoIsWatching", "common.signOut"]
    assert valence.asked == []
