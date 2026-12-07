from __future__ import annotations

import xbmcplugin

from valence.entry import Entry

_SORTS = {
    "movies": (
        xbmcplugin.SORT_METHOD_LABEL_IGNORE_THE,
        xbmcplugin.SORT_METHOD_VIDEO_YEAR,
        xbmcplugin.SORT_METHOD_DATEADDED,
        xbmcplugin.SORT_METHOD_VIDEO_RATING,
    ),
    "tvshows": (
        xbmcplugin.SORT_METHOD_LABEL_IGNORE_THE,
        xbmcplugin.SORT_METHOD_VIDEO_YEAR,
        xbmcplugin.SORT_METHOD_VIDEO_RATING,
    ),
    "episodes": (xbmcplugin.SORT_METHOD_EPISODE, xbmcplugin.SORT_METHOD_LABEL),
    "albums": (xbmcplugin.SORT_METHOD_LABEL_IGNORE_THE, xbmcplugin.SORT_METHOD_ARTIST_IGNORE_THE),
    "artists": (xbmcplugin.SORT_METHOD_LABEL_IGNORE_THE,),
    "songs": (xbmcplugin.SORT_METHOD_TRACKNUM, xbmcplugin.SORT_METHOD_TITLE),
}


def fill_folder(
    handle: int, entries: list[Entry], content: str = "", *, is_kept: bool = True
) -> None:
    """Hands Kodi a folder's entries, with the ways it may sort them for what they are.

    Args:
        handle: The folder Kodi asked for.
        entries: What's in it, in the order to show them.
        content: Kodi's name for what the entries are, such as `movies`, or empty for a menu.
        is_kept: Whether Kodi may keep the folder to go back to, rather than asking again.
    """
    if content:
        xbmcplugin.setContent(handle, content)
    xbmcplugin.addSortMethod(handle, xbmcplugin.SORT_METHOD_UNSORTED)
    for sort in _SORTS.get(content, ()):
        xbmcplugin.addSortMethod(handle, sort)
    xbmcplugin.addDirectoryItems(
        handle, [(entry.url, entry.listed, entry.is_folder) for entry in entries], len(entries)
    )
    xbmcplugin.endOfDirectory(handle, succeeded=True, cacheToDisc=is_kept)
