from __future__ import annotations

from valence.account import Account
from valence.art_of import art_of

ACCOUNT = Account(server="http://v", token="t", profile_id=None, profile_name=None)

ARTWORK = {
    "artwork": {
        "poster": "/api/artwork/p",
        "backdrop": "/api/artwork/still",
        "titleBackdrop": "/api/artwork/show",
        "logo": "/api/artwork/l",
    }
}


def test_names_each_picture_at_its_size_with_no_token():
    art = art_of(ACCOUNT, ARTWORK)

    assert art == {
        "poster": "http://v/api/artwork/p-w640.webp",
        "fanart": "http://v/api/artwork/still-w1280.webp",
        "landscape": "http://v/api/artwork/still-w1280.webp",
        "clearlogo": "http://v/api/artwork/l-w640.webp",
        "thumb": "http://v/api/artwork/p-w640.webp",
    }


def test_shows_an_episode_by_its_still_over_its_programmes_backdrop():
    art = art_of(ACCOUNT, ARTWORK, is_episode=True)

    assert art["thumb"] == "http://v/api/artwork/still-w640.webp"
    assert art["fanart"] == "http://v/api/artwork/show-w1280.webp"
    assert art["tvshow.poster"] == "http://v/api/artwork/p-w640.webp"
    assert "poster" not in art


def test_falls_back_to_the_landscape_picture_without_a_poster():
    art = art_of(ACCOUNT, {"artwork": {"titleBackdrop": "/api/artwork/show"}})

    assert art["thumb"] == "http://v/api/artwork/show-w1280.webp"
