from __future__ import annotations

import xbmcplugin

from valence.album_entry import album_entry
from valence.every_page import every_page
from valence.fill_folder import fill_folder
from valence.read_account import read_account

_PAGE = 500


def show_albums(handle: int, asked: dict[str, str]) -> None:
    """Every album the profile can hear, by title."""
    account = read_account()
    found = (
        None
        if account is None
        else every_page(account, "/api/music/albums", "albums", _PAGE, {"order": "title"})
    )
    if account is None or found is None:
        xbmcplugin.endOfDirectory(handle, succeeded=False)
        return
    entries = [entry for entry in (album_entry(account, album) for album in found) if entry]
    fill_folder(handle, entries, "albums")
