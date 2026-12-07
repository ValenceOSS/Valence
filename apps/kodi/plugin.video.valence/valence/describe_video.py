from __future__ import annotations

import xbmcgui

from valence.read_number import read_number
from valence.read_text import read_text
from valence.read_texts import read_texts
from valence.read_whole import read_whole
from valence.watched import Watched


def describe_video(
    listed: xbmcgui.ListItem, found: object, kind: str, watched: Watched | None
) -> None:
    """Fills in what Kodi shows about a film or an episode, and where the profile got to in it.

    Where the profile got to is always set, unwatched and from the start included, so Kodi shows
    Valence's place rather than one from its own database.

    Args:
        listed: Kodi's entry for it.
        found: The title, as Valence lists it.
        kind: Kodi's name for what it is, `movie` or `episode`.
        watched: Where the profile got to in it, where it started it.
    """
    tag = listed.getVideoInfoTag()
    tag.setMediaType(kind)
    tag.setTitle(read_text(found, "title") or "")
    for key, set_text in (
        ("sortTitle", tag.setSortTitle),
        ("overview", tag.setPlot),
        ("tagline", tag.setTagLine),
        ("certification", tag.setMpaa),
        ("seriesTitle", tag.setTvShowTitle),
    ):
        text = read_text(found, key)
        if text:
            set_text(text)
    year = read_whole(found, "year")
    if year:
        tag.setYear(year)
    released = read_text(found, "releaseDate")
    if released:
        tag.setPremiered(released[:10])
    added = read_text(found, "addedAt")
    if added:
        tag.setDateAdded(added[:19].replace("T", " "))
    genres = read_texts(found, "genres")
    if genres:
        tag.setGenres(genres)
    rating = read_number(found, "rating")
    if rating:
        tag.setRating(rating)
    duration = read_number(found, "durationSeconds") or 0.0
    if duration > 0:
        tag.setDuration(int(duration))
    season = read_whole(found, "seasonNumber")
    if season is not None:
        tag.setSeason(season)
    episode = read_whole(found, "episodeNumber")
    if episode is not None:
        tag.setEpisode(episode)
    external = read_text(found, "externalId")
    if external and kind == "movie":
        tag.setUniqueIDs({"tmdb": external}, "tmdb")
    is_finished = watched is not None and watched.is_finished
    tag.setPlaycount(1 if is_finished else 0)
    place = watched.position_seconds if watched is not None and not is_finished else 0.0
    total = (watched.duration_seconds if watched is not None else 0.0) or duration or 1.0
    tag.setResumePoint(place, total)
