from __future__ import annotations

import urllib.parse

import xbmcgui
import xbmcplugin

from valence.read_account import read_account
from valence.signed_for_kodi import signed_for_kodi


def play_track(handle: int, asked: dict[str, str]) -> None:
    """Plays a track, as its original file wherever Kodi can take it."""
    account = read_account()
    track_id = asked.get("id", "")
    if account is None or not track_id:
        xbmcplugin.setResolvedUrl(handle, False, xbmcgui.ListItem(offscreen=True))
        return
    address = (
        f"{account.server}/api/music/tracks/{urllib.parse.quote(track_id)}/stream?quality=lossless"
    )
    listed = xbmcgui.ListItem(offscreen=True)
    listed.setPath(signed_for_kodi(address, account))
    listed.setContentLookup(False)
    xbmcplugin.setResolvedUrl(handle, True, listed)
