from __future__ import annotations

import urllib.parse

import xbmcplugin

from valence.album_entry import album_entry
from valence.ask_valence import ask_valence
from valence.body_of import body_of
from valence.fill_folder import fill_folder
from valence.read_account import read_account
from valence.read_list import read_list


def show_artist(handle: int, asked: dict[str, str]) -> None:
    """An artist's albums, then the ones they appear on."""
    account = read_account()
    artist_id = urllib.parse.quote(asked.get("id", ""))
    body = (
        None
        if account is None
        else body_of(
            ask_valence(account.server, "GET", f"/api/music/artists/{artist_id}", account=account)
        )
    )
    if account is None or body is None:
        xbmcplugin.endOfDirectory(handle, succeeded=False)
        return
    albums = read_list(body, "albums") + read_list(body, "appearsOn")
    entries = [entry for entry in (album_entry(account, album) for album in albums) if entry]
    fill_folder(handle, entries, "albums")
