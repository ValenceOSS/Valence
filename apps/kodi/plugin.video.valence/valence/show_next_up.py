from __future__ import annotations

import xbmcplugin

from valence.ask_valence import ask_valence
from valence.body_of import body_of
from valence.fill_folder import fill_folder
from valence.progress_by_media import progress_by_media
from valence.read_account import read_account
from valence.read_list import read_list
from valence.read_object import read_object
from valence.video_entry import video_entry


def show_next_up(handle: int, asked: dict[str, str]) -> None:
    """The next episode of each programme the profile is part way through."""
    account = read_account()
    body = (
        None
        if account is None
        else body_of(ask_valence(account.server, "GET", "/api/up-next", account=account))
    )
    if account is None or body is None:
        xbmcplugin.endOfDirectory(handle, succeeded=False)
        return
    watched = progress_by_media(account)
    episodes = [read_object(each, "episode") for each in read_list(body, "episodes")]
    entries = [
        entry for entry in (video_entry(account, each, watched) for each in episodes) if entry
    ]
    fill_folder(handle, entries, "episodes", is_kept=False)
