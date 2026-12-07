from __future__ import annotations

import urllib.parse

import xbmc

from valence.ask_valence import ask_valence
from valence.body_of import body_of
from valence.read_account import read_account


def mark_unwatched(handle: int, asked: dict[str, str]) -> None:
    """Marks a film or an episode as not watched, forgetting where the profile got to in it."""
    account = read_account()
    media_id = asked.get("id", "")
    if account is None or not media_id:
        return
    answer = ask_valence(
        account.server,
        "DELETE",
        f"/api/media/{urllib.parse.quote(media_id)}/progress",
        account=account,
    )
    if body_of(answer) is not None or answer.status == 204:
        xbmc.executebuiltin("Container.Refresh")
