from __future__ import annotations

import xbmcplugin

from valence.entry import Entry
from valence.fill_folder import fill_folder
from valence.progress_by_media import progress_by_media
from valence.read_account import read_account
from valence.read_list import read_list
from valence.read_show import read_show
from valence.read_text import read_text
from valence.read_whole import read_whole
from valence.video_entry import video_entry


def show_episodes(handle: int, asked: dict[str, str], show: object | None = None) -> None:
    """One season's episodes, each with its story where Valence knows it.

    Args:
        handle: The folder Kodi asked for.
        asked: The library, the programme and the season.
        show: The programme with its seasons, where it has already been read.
    """
    account = read_account()
    if account is None:
        xbmcplugin.endOfDirectory(handle, succeeded=False)
        return
    if show is None:
        show = read_show(account, asked.get("library", ""), asked.get("show", ""))
    if show is None:
        xbmcplugin.endOfDirectory(handle, succeeded=False)
        return
    asked_season = asked.get("season", "")
    wanted = int(asked_season) if asked_season.isdigit() else None
    stories: dict[int | None, str] = {}
    for shape in read_list(show, "shape"):
        if read_whole(shape, "seasonNumber") != wanted:
            continue
        for episode in read_list(shape, "episodes"):
            overview = read_text(episode, "overview")
            if overview:
                stories[read_whole(episode, "episodeNumber")] = overview
    watched = progress_by_media(account)
    entries: list[Entry] = []
    for season in read_list(show, "seasons"):
        if read_whole(season, "seasonNumber") != wanted:
            continue
        for episode in read_list(season, "episodes"):
            entry = video_entry(account, episode, watched)
            if entry is None:
                continue
            story = stories.get(read_whole(episode, "episodeNumber"))
            if story:
                entry.listed.getVideoInfoTag().setPlot(story)
            entries.append(entry)
    fill_folder(handle, entries, "episodes", is_kept=False)
