from __future__ import annotations

from valence.show_albums import show_albums


def test_lists_every_album_by_title(kodi, valence, signed_in):
    valence.answer(
        "GET",
        "/api/music/albums",
        (200, {"albums": [{"id": "a", "title": "Silent Alarm"}], "total": 1}),
    )

    show_albums(1, {})

    assert kodi.folder.labels == ["Silent Alarm"]
    assert valence.asked[0].query["order"] == "title"
