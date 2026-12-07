from __future__ import annotations

from valence.show_artist import show_artist


def test_lists_an_artists_albums_then_the_ones_they_appear_on(kodi, valence, signed_in):
    valence.answer(
        "GET",
        "/api/music/artists/bp",
        (
            200,
            {
                "albums": [{"id": "a", "title": "Silent Alarm"}],
                "appearsOn": [{"id": "b", "title": "Mix"}],
            },
        ),
    )

    show_artist(1, {"id": "bp"})

    assert kodi.folder.labels == ["Silent Alarm", "Mix"]
