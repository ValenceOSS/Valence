from __future__ import annotations

import urllib.parse

from valence.mark_unwatched import mark_unwatched
from valence.mark_watched import mark_watched
from valence.play import play
from valence.play_track import play_track
from valence.search_music import search_music
from valence.search_videos import search_videos
from valence.show_album import show_album
from valence.show_albums import show_albums
from valence.show_artist import show_artist
from valence.show_artists import show_artists
from valence.show_continue_watching import show_continue_watching
from valence.show_episodes import show_episodes
from valence.show_films import show_films
from valence.show_home import show_home
from valence.show_next_up import show_next_up
from valence.show_seasons import show_seasons
from valence.show_shows import show_shows
from valence.sign_in import sign_in
from valence.sign_out import sign_out
from valence.switch_profile import switch_profile

_PAGES = {
    "films": show_films,
    "shows": show_shows,
    "seasons": show_seasons,
    "episodes": show_episodes,
    "continue": show_continue_watching,
    "next_up": show_next_up,
    "search": search_videos,
    "albums": show_albums,
    "album": show_album,
    "artists": show_artists,
    "artist": show_artist,
    "search_music": search_music,
    "play": play,
    "track": play_track,
    "watched": mark_watched,
    "unwatched": mark_unwatched,
    "sign_in": sign_in,
    "sign_out": sign_out,
    "choose_profile": switch_profile,
}


def route(arguments: list[str]) -> None:
    """Answers what Kodi asked the add-on for, from the arguments Kodi starts it with.

    Args:
        arguments: Kodi's arguments: the add-on's address, the folder's handle and the query.
    """
    handle = int(arguments[1]) if len(arguments) > 1 and arguments[1].lstrip("-").isdigit() else -1
    query = arguments[2].lstrip("?") if len(arguments) > 2 else ""
    asked = {name: values[0] for name, values in urllib.parse.parse_qs(query).items() if values}
    _PAGES.get(asked.get("go", ""), show_home)(handle, asked)
