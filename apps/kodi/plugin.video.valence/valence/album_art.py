from __future__ import annotations

import urllib.parse

from valence.account import Account
from valence.signed_for_kodi import signed_for_kodi


def album_art(account: Account, album_id: str) -> dict[str, str]:
    """An album's cover, for Kodi to show as its picture.

    Album covers are only served signed in, so the address carries the session the way Kodi
    sends headers.
    """
    cover = signed_for_kodi(
        f"{account.server}/api/music/albums/{urllib.parse.quote(album_id)}/artwork?size=medium",
        account,
    )
    return {"thumb": cover, "icon": cover, "poster": cover}
