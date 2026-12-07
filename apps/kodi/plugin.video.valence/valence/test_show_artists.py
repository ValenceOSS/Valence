from __future__ import annotations

from valence.show_artists import show_artists


def test_lists_every_artist(kodi, valence, signed_in):
    valence.answer(
        "GET",
        "/api/music/artists",
        (200, {"artists": [{"id": "bp", "name": "Bloc Party"}], "total": 1}),
    )

    show_artists(1, {})

    assert kodi.folder.labels == ["Bloc Party"]
    assert kodi.folder.content == "artists"
