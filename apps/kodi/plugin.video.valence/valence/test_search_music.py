from __future__ import annotations

from valence.search_music import search_music


def test_finds_artists_then_albums_then_tracks(kodi, valence, signed_in):
    valence.answer(
        "GET",
        "/api/music/search",
        (
            200,
            {
                "artists": [{"id": "bp", "name": "Bloc Party"}],
                "albums": [{"id": "sa", "title": "Silent Alarm"}],
                "tracks": [{"id": "t", "title": "Banquet"}],
            },
        ),
    )

    search_music(1, {"words": "bloc"})

    assert kodi.folder.labels == ["Bloc Party", "Silent Alarm", "Banquet"]
    assert valence.asked[0].query == {"q": "bloc"}
