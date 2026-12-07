from __future__ import annotations

from valence.account import Account
from valence.track_entry import track_entry

ACCOUNT = Account(server="http://v", token="t", profile_id=None, profile_name=None)


def test_plays_a_track_with_its_place_on_the_album():
    entry = track_entry(
        ACCOUNT,
        {
            "id": "t1",
            "title": "Like Eating Glass",
            "artists": [{"name": "Bloc Party"}, {"name": "Guest"}],
            "album": {"id": "sa", "title": "Silent Alarm", "hasArtwork": True},
            "trackNumber": 1,
            "discNumber": 1,
            "durationSeconds": 261.9,
        },
        "Bloc Party",
    )

    assert entry is not None
    assert entry.url == "plugin://plugin.video.valence/?go=track&id=t1"
    assert entry.listed.properties["IsPlayable"] == "true"
    values = entry.listed.music.values
    assert values["Artist"] == "Bloc Party / Guest"
    assert (values["Album"], values["AlbumArtist"]) == ("Silent Alarm", "Bloc Party")
    assert (values["Track"], values["Disc"], values["Duration"]) == (1, 1, 261)
    assert "thumb" in entry.listed.art


def test_leaves_out_a_track_with_no_id():
    assert track_entry(ACCOUNT, {"title": "?"}) is None
