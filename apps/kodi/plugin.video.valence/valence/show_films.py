from __future__ import annotations

import xbmcplugin

from valence.every_page import every_page
from valence.fill_folder import fill_folder
from valence.progress_by_media import progress_by_media
from valence.read_account import read_account
from valence.video_entry import video_entry

_PAGE = 200


def show_films(handle: int, asked: dict[str, str]) -> None:
    """Every film in a library, with where the profile got to in each."""
    account = read_account()
    library_id = asked.get("library", "")
    found = (
        None
        if account is None
        else every_page(
            account,
            f"/api/libraries/{library_id}/items",
            "items",
            _PAGE,
            {"kind": "films", "order": "title", "details": "full"},
        )
    )
    if account is None or found is None:
        xbmcplugin.endOfDirectory(handle, succeeded=False)
        return
    watched = progress_by_media(account)
    entries = [entry for entry in (video_entry(account, film, watched) for film in found) if entry]
    fill_folder(handle, entries, "movies", is_kept=False)
