from __future__ import annotations

from valence.account import Account
from valence.album_art import album_art


def test_signs_the_cover_and_uses_it_for_every_picture():
    account = Account(server="http://v", token="t", profile_id=None, profile_name=None)

    art = album_art(account, "an album")

    assert art["thumb"].startswith("http://v/api/music/albums/an%20album/artwork?size=medium|")
    assert art["thumb"] == art["icon"] == art["poster"]
