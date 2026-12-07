from __future__ import annotations

import xbmcgui
import xbmcplugin

from valence.entry import Entry
from valence.fill_folder import fill_folder
from valence.find_items import find_items
from valence.progress_by_media import progress_by_media
from valence.read_account import read_account
from valence.read_text import read_text
from valence.say import say
from valence.show_entry import show_entry
from valence.video_entry import video_entry


def search_videos(handle: int, asked: dict[str, str]) -> None:
    """Asks for some words and finds the films and programmes they match."""
    account = read_account()
    words = asked.get("words") or xbmcgui.Dialog().input(say("common.search"))
    if account is None or not words.strip():
        xbmcplugin.endOfDirectory(handle, succeeded=False)
        return
    found = find_items(account, {"search": words.strip(), "shows": "once"})
    if found is None:
        xbmcplugin.endOfDirectory(handle, succeeded=False)
        return
    watched = progress_by_media(account)
    entries: list[Entry] = []
    for item in found:
        series_id = read_text(item, "seriesId")
        library_id = read_text(item, "libraryId") or ""
        if series_id is None:
            entry = video_entry(account, item, watched)
        else:
            show = {
                "id": series_id,
                "title": read_text(item, "seriesTitle") or read_text(item, "title"),
                "artwork": item.get("artwork") if isinstance(item, dict) else None,
            }
            entry = show_entry(account, library_id, show)
        if entry is not None:
            entries.append(entry)
    fill_folder(handle, entries, "videos", is_kept=False)
