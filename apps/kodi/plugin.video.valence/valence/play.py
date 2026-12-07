from __future__ import annotations

import json
import urllib.parse

import xbmcaddon
import xbmcgui
import xbmcplugin

from valence.ask_valence import ask_valence
from valence.body_of import body_of
from valence.kodi_device_profile import kodi_device_profile
from valence.playing_property import PLAYING_PROPERTY
from valence.read_account import read_account
from valence.read_number import read_number
from valence.read_object import read_object
from valence.read_text import read_text
from valence.signed_for_kodi import signed_for_kodi
from valence.this_device_id import this_device_id

_HOME_WINDOW = 10000

_QUALITIES = ("2160p", "1080p", "720p", "480p")


def play(handle: int, asked: dict[str, str]) -> None:
    """Starts a film or an episode, planned by Valence for what Kodi plays.

    Kodi plays the file itself where it can, and Valence's stream of it where it can't. The
    background service is told what started, so it can report where the profile got to and keep
    the session alive.
    """
    account = read_account()
    media_id = asked.get("id", "")
    if account is None or not media_id:
        xbmcplugin.setResolvedUrl(handle, False, xbmcgui.ListItem(offscreen=True))
        return
    quoted = urllib.parse.quote(media_id)
    asking: dict[str, object] = {
        "deviceProfile": kodi_device_profile(),
        "clientId": this_device_id(),
    }
    quality = xbmcaddon.Addon().getSetting("quality")
    if quality in _QUALITIES:
        asking["requestedQuality"] = quality
    session = body_of(
        ask_valence(
            account.server, "POST", f"/api/playback/{quoted}/session", account=account, body=asking
        )
    )
    delivery = read_object(session, "delivery")
    kind = read_text(delivery, "kind")
    path = read_text(delivery, "manifestUrl" if kind == "hls" else "url")
    session_id = read_text(session, "sessionId")
    if session is None or path is None or session_id is None:
        xbmcplugin.setResolvedUrl(handle, False, xbmcgui.ListItem(offscreen=True))
        return
    detail = ask_valence(account.server, "GET", f"/api/media/{quoted}", account=account).body
    listed = xbmcgui.ListItem(read_text(detail, "title") or "", offscreen=True)
    listed.setPath(signed_for_kodi(account.server + path, account))
    listed.setContentLookup(False)
    if kind == "hls":
        listed.setMimeType("application/vnd.apple.mpegurl")
    overview = read_text(read_object(detail, "metadata"), "overview")
    if overview:
        listed.getVideoInfoTag().setPlot(overview)
    xbmcgui.Window(_HOME_WINDOW).setProperty(
        PLAYING_PROPERTY,
        json.dumps(
            {
                "mediaId": media_id,
                "sessionId": session_id,
                "isHls": kind == "hls",
                "durationSeconds": read_number(detail, "durationSeconds") or 0,
            }
        ),
    )
    xbmcplugin.setResolvedUrl(handle, True, listed)
