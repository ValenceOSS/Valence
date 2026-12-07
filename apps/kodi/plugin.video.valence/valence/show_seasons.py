from __future__ import annotations

import xbmcgui
import xbmcplugin

from valence.art_of import art_of
from valence.entry import Entry
from valence.fill_folder import fill_folder
from valence.plugin_url import plugin_url
from valence.progress_by_media import progress_by_media
from valence.read_account import read_account
from valence.read_list import read_list
from valence.read_show import read_show
from valence.read_text import read_text
from valence.read_whole import read_whole
from valence.season_label import season_label
from valence.show_episodes import show_episodes


def show_seasons(handle: int, asked: dict[str, str]) -> None:
    """A programme's seasons, or its episodes straight away where it has only one season."""
    account = read_account()
    library_id = asked.get("library", "")
    show_id = asked.get("show", "")
    show = None if account is None else read_show(account, library_id, show_id)
    if account is None or show is None:
        xbmcplugin.endOfDirectory(handle, succeeded=False)
        return
    seasons = read_list(show, "seasons")
    if len(seasons) == 1:
        number = read_whole(seasons[0], "seasonNumber")
        show_episodes(handle, {**asked, "season": "" if number is None else str(number)}, show)
        return
    shapes = {read_whole(shape, "seasonNumber"): shape for shape in read_list(show, "shape")}
    watched = progress_by_media(account)
    title = read_text(show, "title") or ""
    art = art_of(account, show)
    entries: list[Entry] = []
    for season in seasons:
        number = read_whole(season, "seasonNumber")
        shape = shapes.get(number)
        listed = xbmcgui.ListItem(season_label(number, read_text(shape, "name")), offscreen=True)
        tag = listed.getVideoInfoTag()
        tag.setMediaType("season")
        tag.setTvShowTitle(title)
        if number is not None:
            tag.setSeason(number)
        overview = read_text(shape, "overview")
        if overview:
            tag.setPlot(overview)
        episodes = [read_text(episode, "id") for episode in read_list(season, "episodes")]
        seen = sum(1 for each in episodes if each and each in watched and watched[each].is_finished)
        listed.setProperty("TotalEpisodes", str(len(episodes)))
        listed.setProperty("WatchedEpisodes", str(seen))
        listed.setProperty("UnWatchedEpisodes", str(len(episodes) - seen))
        if episodes and seen == len(episodes):
            tag.setPlaycount(1)
        listed.setArt(art)
        entries.append(
            Entry(
                url=plugin_url(
                    "episodes",
                    library=library_id,
                    show=show_id,
                    season="" if number is None else str(number),
                ),
                listed=listed,
                is_folder=True,
            )
        )
    fill_folder(handle, entries, "seasons", is_kept=False)
