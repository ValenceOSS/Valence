from __future__ import annotations

from valence.show_album import show_album


def test_lists_an_albums_tracks_as_its_artists(kodi, valence, signed_in):
    valence.answer(
        "GET",
        "/api/music/albums/sa",
        (
            200,
            {
                "album": {"artist": {"name": "Bloc Party"}},
                "tracks": [{"id": "t", "title": "Helicopter"}],
            },
        ),
    )

    show_album(1, {"id": "sa"})

    assert kodi.folder.labels == ["Helicopter"]
    assert kodi.folder.entries[0][1].music.values["AlbumArtist"] == "Bloc Party"
    assert kodi.folder.content == "songs"
