from __future__ import annotations

import xbmcaddon
import xbmcgui

from valence.entry import Entry

_ICONS = {
    "folder": "DefaultFolder.png",
    "films": "DefaultMovies.png",
    "shows": "DefaultTVShows.png",
    "music": "DefaultMusicAlbums.png",
    "artists": "DefaultMusicArtists.png",
    "search": "DefaultAddonsSearch.png",
    "resume": "DefaultInProgressShows.png",
    "next": "DefaultRecentlyAddedEpisodes.png",
    "profile": "DefaultUser.png",
    "signOut": "DefaultAddonNone.png",
    "signIn": "DefaultUser.png",
}


def menu_entry(
    label: str, url: str, icon: str, *, is_folder: bool = True, detail: str = ""
) -> Entry:
    """An entry in one of the add-on's menus, with one of Kodi's own icons on Valence's backdrop.

    Args:
        label: What it says.
        url: The page or action it opens.
        icon: Which kind of icon, such as `films` or `search`.
        is_folder: Whether it opens a page, rather than doing something.
        detail: What Kodi shows beside the label, such as who is watching.

    Returns:
        The entry.
    """
    listed = xbmcgui.ListItem(label, detail, offscreen=True)
    picture = _ICONS.get(icon, _ICONS["folder"])
    backdrop = xbmcaddon.Addon().getAddonInfo("fanart")
    listed.setArt({"icon": picture, "thumb": picture, "fanart": backdrop})
    return Entry(url=url, listed=listed, is_folder=is_folder)
