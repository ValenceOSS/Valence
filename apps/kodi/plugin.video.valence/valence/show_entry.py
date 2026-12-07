from __future__ import annotations

import xbmcgui

from valence.account import Account
from valence.art_of import art_of
from valence.entry import Entry
from valence.plugin_url import plugin_url
from valence.read_number import read_number
from valence.read_text import read_text
from valence.read_texts import read_texts
from valence.read_whole import read_whole


def show_entry(account: Account, library_id: str, found: object) -> Entry | None:
    """Kodi's entry for a programme, which opens its seasons.

    Args:
        account: The server it is on.
        library_id: The library it is in.
        found: The programme, as Valence lists it.

    Returns:
        The entry, or None where the programme can't be read.
    """
    show_id = read_text(found, "id")
    if show_id is None:
        return None
    title = read_text(found, "title") or ""
    listed = xbmcgui.ListItem(title, offscreen=True)
    tag = listed.getVideoInfoTag()
    tag.setMediaType("tvshow")
    tag.setTitle(title)
    tag.setTvShowTitle(title)
    year = read_whole(found, "year")
    if year:
        tag.setYear(year)
    genres = read_texts(found, "genres")
    if genres:
        tag.setGenres(genres)
    rating = read_number(found, "rating")
    if rating:
        tag.setRating(rating)
    overview = read_text(found, "overview")
    if overview:
        tag.setPlot(overview)
    episodes = read_whole(found, "episodeCount") or 0
    unwatched = read_whole(found, "unwatchedCount")
    listed.setProperty("TotalEpisodes", str(episodes))
    if unwatched is not None:
        listed.setProperty("UnWatchedEpisodes", str(unwatched))
        listed.setProperty("WatchedEpisodes", str(max(episodes - unwatched, 0)))
        if episodes > 0 and unwatched == 0:
            tag.setPlaycount(1)
    listed.setArt(art_of(account, found))
    return Entry(
        url=plugin_url("seasons", library=library_id, show=show_id), listed=listed, is_folder=True
    )
