from __future__ import annotations

import urllib.parse

import xbmcgui

from valence.account import Account
from valence.album_art import album_art
from valence.entry import Entry
from valence.plugin_url import plugin_url
from valence.read_flag import read_flag
from valence.read_text import read_text
from valence.signed_for_kodi import signed_for_kodi


def artist_entry(account: Account, found: object) -> Entry | None:
    """Kodi's entry for an artist, which opens their albums.

    Returns:
        The entry, or None where the artist can't be read.
    """
    artist_id = read_text(found, "id")
    if artist_id is None:
        return None
    name = read_text(found, "name") or ""
    listed = xbmcgui.ListItem(name, offscreen=True)
    tag = listed.getMusicInfoTag()
    tag.setMediaType("artist")
    tag.setArtist(name)
    tag.setTitle(name)
    if read_flag(found, "hasImage"):
        picture = signed_for_kodi(
            f"{account.server}/api/music/artists/{urllib.parse.quote(artist_id)}/image", account
        )
        listed.setArt({"thumb": picture, "icon": picture, "fanart": picture})
    else:
        cover = read_text(found, "imageAlbumId")
        if cover:
            listed.setArt(album_art(account, cover))
    return Entry(url=plugin_url("artist", id=artist_id), listed=listed, is_folder=True)
