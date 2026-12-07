from __future__ import annotations

import xbmcgui

from valence.account import Account
from valence.album_art import album_art
from valence.entry import Entry
from valence.plugin_url import plugin_url
from valence.read_flag import read_flag
from valence.read_list import read_list
from valence.read_number import read_number
from valence.read_object import read_object
from valence.read_text import read_text
from valence.read_whole import read_whole


def track_entry(account: Account, found: object, album_artist: str = "") -> Entry | None:
    """Kodi's entry for a track, which plays it.

    Args:
        account: The server it is on.
        found: The track, as Valence lists it.
        album_artist: Whose album it is on, where that's known.

    Returns:
        The entry, or None where the track can't be read.
    """
    track_id = read_text(found, "id")
    if track_id is None:
        return None
    title = read_text(found, "title") or ""
    artists = [
        name for name in (read_text(each, "name") for each in read_list(found, "artists")) if name
    ]
    album = read_object(found, "album")
    listed = xbmcgui.ListItem(title, offscreen=True)
    tag = listed.getMusicInfoTag()
    tag.setMediaType("song")
    tag.setTitle(title)
    tag.setArtist(" / ".join(artists))
    tag.setAlbum(read_text(album, "title") or "")
    if album_artist:
        tag.setAlbumArtist(album_artist)
    number = read_whole(found, "trackNumber")
    if number:
        tag.setTrack(number)
    disc = read_whole(found, "discNumber")
    if disc:
        tag.setDisc(disc)
    duration = read_number(found, "durationSeconds")
    if duration:
        tag.setDuration(int(duration))
    album_id = read_text(album, "id")
    if album_id and read_flag(album, "hasArtwork"):
        listed.setArt(album_art(account, album_id))
    listed.setProperty("IsPlayable", "true")
    return Entry(url=plugin_url("track", id=track_id), listed=listed, is_folder=False)
