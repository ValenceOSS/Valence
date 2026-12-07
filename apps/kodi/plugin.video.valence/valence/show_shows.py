from __future__ import annotations

import xbmcplugin

from valence.ask_valence import ask_valence
from valence.body_of import body_of
from valence.every_page import every_page
from valence.fill_folder import fill_folder
from valence.progress_by_media import progress_by_media
from valence.read_account import read_account
from valence.read_list import read_list
from valence.read_text import read_text
from valence.show_entry import show_entry
from valence.video_entry import video_entry

_PAGE = 200
_THE = "the "


def show_shows(handle: int, asked: dict[str, str]) -> None:
    """Every programme in a library by title, and in an anime library its films after them."""
    account = read_account()
    library_id = asked.get("library", "")
    if account is None:
        xbmcplugin.endOfDirectory(handle, succeeded=False)
        return
    body = body_of(
        ask_valence(account.server, "GET", f"/api/libraries/{library_id}/shows", account=account)
    )
    if body is None:
        xbmcplugin.endOfDirectory(handle, succeeded=False)
        return
    entries = [
        entry
        for entry in (
            show_entry(account, library_id, show)
            for show in sorted(read_list(body, "shows"), key=_title_order)
        )
        if entry
    ]
    if asked.get("kind") == "anime":
        films = every_page(
            account,
            f"/api/libraries/{library_id}/items",
            "items",
            _PAGE,
            {"kind": "films", "order": "title", "details": "full"},
        )
        watched = progress_by_media(account) if films else {}
        entries += [
            entry
            for entry in (video_entry(account, film, watched) for film in films or [])
            if entry
        ]
    fill_folder(handle, entries, "tvshows", is_kept=False)


def _title_order(show: object) -> str:
    """Where a programme falls by its title, leaving out a leading "The" as Kodi's own sort does."""
    title = (read_text(show, "title") or "").casefold()
    return title[len(_THE) :] if title.startswith(_THE) else title
