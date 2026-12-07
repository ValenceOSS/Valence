from __future__ import annotations

import urllib.parse

import xbmcplugin

from valence.ask_valence import ask_valence
from valence.body_of import body_of
from valence.fill_folder import fill_folder
from valence.read_account import read_account
from valence.read_list import read_list
from valence.read_object import read_object
from valence.read_text import read_text
from valence.track_entry import track_entry


def show_album(handle: int, asked: dict[str, str]) -> None:
    """An album's tracks, in order."""
    account = read_account()
    album_id = urllib.parse.quote(asked.get("id", ""))
    body = (
        None
        if account is None
        else body_of(
            ask_valence(account.server, "GET", f"/api/music/albums/{album_id}", account=account)
        )
    )
    if account is None or body is None:
        xbmcplugin.endOfDirectory(handle, succeeded=False)
        return
    artist = read_text(read_object(read_object(body, "album"), "artist"), "name") or ""
    entries = [
        entry
        for entry in (track_entry(account, track, artist) for track in read_list(body, "tracks"))
        if entry
    ]
    fill_folder(handle, entries, "songs")
