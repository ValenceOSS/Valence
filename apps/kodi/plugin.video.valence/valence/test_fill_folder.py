from __future__ import annotations

import xbmcgui
import xbmcplugin

from valence.entry import Entry
from valence.fill_folder import fill_folder


def test_hands_kodi_the_entries_and_the_sorts_for_what_they_are(kodi):
    entry = Entry(url="plugin://x", listed=xbmcgui.ListItem("A"), is_folder=False)

    fill_folder(1, [entry], "movies", is_kept=False)

    assert kodi.folder.labels == ["A"]
    assert kodi.folder.content == "movies"
    assert kodi.folder.sorts[0] == xbmcplugin.SORT_METHOD_UNSORTED
    assert xbmcplugin.SORT_METHOD_VIDEO_YEAR in kodi.folder.sorts
    assert (kodi.folder.succeeded, kodi.folder.is_kept) == (True, False)


def test_a_menu_keeps_the_order_it_was_given(kodi):
    fill_folder(1, [])

    assert kodi.folder.sorts == [xbmcplugin.SORT_METHOD_UNSORTED]
    assert kodi.folder.content == ""
