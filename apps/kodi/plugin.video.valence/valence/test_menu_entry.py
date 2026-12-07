from __future__ import annotations

from valence.menu_entry import menu_entry


def test_shows_kodis_own_icon_on_valences_backdrop(kodi):
    entry = menu_entry("Films", "plugin://x", "films", detail="Ada")

    assert entry.is_folder is True
    assert entry.listed.label2 == "Ada"
    assert entry.listed.art["icon"] == "DefaultMovies.png"
    assert entry.listed.art["fanart"] == str(kodi.addon / "resources" / "fanart.png")


def test_falls_back_to_a_folder_icon():
    assert menu_entry("?", "plugin://x", "nothing", is_folder=False).listed.art["icon"] == (
        "DefaultFolder.png"
    )
