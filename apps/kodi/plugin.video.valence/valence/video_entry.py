from __future__ import annotations

import xbmcgui

from valence.account import Account
from valence.art_of import art_of
from valence.describe_video import describe_video
from valence.entry import Entry
from valence.plugin_url import plugin_url
from valence.read_number import read_number
from valence.read_text import read_text
from valence.say import say
from valence.watched import Watched


def video_entry(account: Account, found: object, watched: dict[str, Watched]) -> Entry | None:
    """Kodi's entry for a film or an episode, which plays it.

    Its menu marks it watched, or not watched.

    Args:
        account: The server it is on.
        found: The title, as Valence lists it.
        watched: Where the profile got to in each title.

    Returns:
        The entry, or None where the title can't be read.
    """
    media_id = read_text(found, "id")
    if media_id is None:
        return None
    is_episode = (
        read_text(found, "seriesId") is not None or read_text(found, "seriesTitle") is not None
    )
    title = read_text(found, "title") or ""
    listed = xbmcgui.ListItem(title, offscreen=True)
    place = watched.get(media_id)
    describe_video(listed, found, "episode" if is_episode else "movie", place)
    listed.setArt(art_of(account, found, is_episode=is_episode))
    listed.setProperty("IsPlayable", "true")
    duration = str(int(read_number(found, "durationSeconds") or 0))
    is_finished = place is not None and place.is_finished
    listed.addContextMenuItems(
        [
            (
                say("common.markAsUnwatched" if is_finished else "common.markAsWatched"),
                "RunPlugin("
                + plugin_url(
                    "unwatched" if is_finished else "watched", id=media_id, duration=duration
                )
                + ")",
            )
        ]
    )
    return Entry(url=plugin_url("play", id=media_id), listed=listed, is_folder=False)
