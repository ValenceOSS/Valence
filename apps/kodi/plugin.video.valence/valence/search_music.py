from __future__ import annotations

import xbmcgui
import xbmcplugin

from valence.album_entry import album_entry
from valence.artist_entry import artist_entry
from valence.ask_valence import ask_valence
from valence.body_of import body_of
from valence.fill_folder import fill_folder
from valence.read_account import read_account
from valence.read_list import read_list
from valence.say import say
from valence.track_entry import track_entry


def search_music(handle: int, asked: dict[str, str]) -> None:
    """Asks for some words and finds the artists, albums and tracks they match."""
    account = read_account()
    words = asked.get("words") or xbmcgui.Dialog().input(say("common.search"))
    if account is None or not words.strip():
        xbmcplugin.endOfDirectory(handle, succeeded=False)
        return
    body = body_of(
        ask_valence(
            account.server, "GET", "/api/music/search", account=account, query={"q": words.strip()}
        )
    )
    if body is None:
        xbmcplugin.endOfDirectory(handle, succeeded=False)
        return
    entries = [
        entry
        for entry in (artist_entry(account, each) for each in read_list(body, "artists"))
        if entry
    ]
    entries += [
        entry
        for entry in (album_entry(account, each) for each in read_list(body, "albums"))
        if entry
    ]
    entries += [
        entry
        for entry in (track_entry(account, each) for each in read_list(body, "tracks"))
        if entry
    ]
    fill_folder(handle, entries, "songs", is_kept=False)
