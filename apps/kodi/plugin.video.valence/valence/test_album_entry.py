from __future__ import annotations

from valence.account import Account
from valence.album_entry import album_entry

ACCOUNT = Account(server="http://v", token="t", profile_id=None, profile_name=None)


def test_opens_an_albums_tracks_with_its_cover():
    entry = album_entry(
        ACCOUNT,
        {
            "id": "sa",
            "title": "Silent Alarm",
            "artist": {"name": "Bloc Party"},
            "year": 2005,
            "genres": ["Indie"],
            "durationSeconds": 3039.9,
            "hasArtwork": True,
        },
    )

    assert entry is not None
    assert entry.url == "plugin://plugin.video.valence/?go=album&id=sa"
    values = entry.listed.music.values
    assert (values["Artist"], values["AlbumArtist"], values["Year"]) == (
        "Bloc Party",
        "Bloc Party",
        2005,
    )
    assert values["Duration"] == 3039
    assert "/api/music/albums/sa/artwork" in entry.listed.art["thumb"]


def test_has_no_picture_without_a_cover():
    entry = album_entry(ACCOUNT, {"id": "sa", "title": "Silent Alarm"})

    assert entry is not None
    assert entry.listed.art == {}


def test_leaves_out_an_album_with_no_id():
    assert album_entry(ACCOUNT, {"title": "?"}) is None
