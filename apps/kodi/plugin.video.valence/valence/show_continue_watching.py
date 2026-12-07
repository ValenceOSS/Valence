from __future__ import annotations

import xbmcplugin

from valence.fill_folder import fill_folder
from valence.find_items import find_items
from valence.progress_by_media import progress_by_media
from valence.read_account import read_account
from valence.read_text import read_text
from valence.video_entry import video_entry

_MOST = 50


def show_continue_watching(handle: int, asked: dict[str, str]) -> None:
    """What the profile started and didn't finish, the most recently watched first."""
    account = read_account()
    if account is None:
        xbmcplugin.endOfDirectory(handle, succeeded=False)
        return
    watched = progress_by_media(account)
    if read_account() is None:
        xbmcplugin.endOfDirectory(handle, succeeded=False)
        return
    started = [
        media_id
        for media_id, place in sorted(
            watched.items(), key=lambda each: each[1].updated_at, reverse=True
        )
        if not place.is_finished and place.position_seconds > 0
    ][:_MOST]
    found = find_items(account, {"ids": ",".join(started)}) if started else []
    if found is None:
        xbmcplugin.endOfDirectory(handle, succeeded=False)
        return
    order = {media_id: at for at, media_id in enumerate(started)}
    found.sort(key=lambda item: order.get(read_text(item, "id") or "", len(order)))
    entries = [entry for entry in (video_entry(account, item, watched) for item in found) if entry]
    fill_folder(handle, entries, "videos", is_kept=False)
