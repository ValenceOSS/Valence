from __future__ import annotations

import urllib.parse

import xbmc

from valence.ask_valence import ask_valence
from valence.body_of import body_of
from valence.read_account import read_account


def mark_watched(handle: int, asked: dict[str, str]) -> None:
    """Marks a film or an episode as watched to the end."""
    account = read_account()
    media_id = asked.get("id", "")
    if account is None or not media_id:
        return
    duration = max(float(asked.get("duration") or 0), 1.0)
    answer = ask_valence(
        account.server,
        "PUT",
        f"/api/media/{urllib.parse.quote(media_id)}/progress",
        account=account,
        body={"positionSeconds": duration, "durationSeconds": duration, "isFinished": True},
    )
    if body_of(answer) is not None or answer.status == 204:
        xbmc.executebuiltin("Container.Refresh")
