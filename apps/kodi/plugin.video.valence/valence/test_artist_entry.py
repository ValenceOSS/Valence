from __future__ import annotations

from valence.account import Account
from valence.artist_entry import artist_entry

ACCOUNT = Account(server="http://v", token="t", profile_id=None, profile_name=None)


def test_shows_an_artists_own_picture():
    entry = artist_entry(ACCOUNT, {"id": "bp", "name": "Bloc Party", "hasImage": True})

    assert entry is not None
    assert entry.url == "plugin://plugin.video.valence/?go=artist&id=bp"
    assert entry.listed.art["thumb"].startswith("http://v/api/music/artists/bp/image|")


def test_shows_one_of_their_covers_where_they_have_no_picture():
    entry = artist_entry(ACCOUNT, {"id": "bp", "name": "Bloc Party", "imageAlbumId": "sa"})

    assert entry is not None
    assert "/api/music/albums/sa/artwork" in entry.listed.art["thumb"]


def test_leaves_out_an_artist_with_no_id():
    assert artist_entry(ACCOUNT, {"name": "?"}) is None
