from __future__ import annotations

import xbmcgui

from valence.account import Account
from valence.album_art import album_art
from valence.entry import Entry
from valence.plugin_url import plugin_url
from valence.read_flag import read_flag
from valence.read_number import read_number
from valence.read_object import read_object
from valence.read_text import read_text
from valence.read_texts import read_texts
from valence.read_whole import read_whole


def album_entry(account: Account, found: object) -> Entry | None:
    """Kodi's entry for an album, which opens its tracks.

    Returns:
        The entry, or None where the album can't be read.
    """
    album_id = read_text(found, "id")
    if album_id is None:
        return None
    title = read_text(found, "title") or ""
    artist = read_text(read_object(found, "artist"), "name") or ""
    listed = xbmcgui.ListItem(title, offscreen=True)
    tag = listed.getMusicInfoTag()
    tag.setMediaType("album")
    tag.setTitle(title)
    tag.setAlbum(title)
    tag.setArtist(artist)
    tag.setAlbumArtist(artist)
    year = read_whole(found, "year")
    if year:
        tag.setYear(year)
    genres = read_texts(found, "genres")
    if genres:
        tag.setGenres(genres)
    duration = read_number(found, "durationSeconds")
    if duration:
        tag.setDuration(int(duration))
    if read_flag(found, "hasArtwork"):
        listed.setArt(album_art(account, album_id))
    return Entry(url=plugin_url("album", id=album_id), listed=listed, is_folder=True)
