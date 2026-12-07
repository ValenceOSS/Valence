from __future__ import annotations

import xbmcplugin

from valence.artist_entry import artist_entry
from valence.every_page import every_page
from valence.fill_folder import fill_folder
from valence.read_account import read_account

_PAGE = 1000


def show_artists(handle: int, asked: dict[str, str]) -> None:
    """Every artist the profile can hear."""
    account = read_account()
    found = None if account is None else every_page(account, "/api/music/artists", "artists", _PAGE)
    if account is None or found is None:
        xbmcplugin.endOfDirectory(handle, succeeded=False)
        return
    entries = [entry for entry in (artist_entry(account, artist) for artist in found) if entry]
    fill_folder(handle, entries, "artists")
