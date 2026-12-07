from __future__ import annotations

from valence.account import Account
from valence.ask_valence import ask_valence
from valence.body_of import body_of
from valence.read_flag import read_flag
from valence.read_list import read_list
from valence.read_number import read_number
from valence.read_text import read_text
from valence.watched import Watched


def progress_by_media(account: Account) -> dict[str, Watched]:
    """Where the profile got to in everything it has started, by title.

    Returns:
        Each title's place, or nothing where the server couldn't say.
    """
    body = body_of(ask_valence(account.server, "GET", "/api/progress", account=account))
    places: dict[str, Watched] = {}
    for entry in read_list(body, "progress"):
        media_id = read_text(entry, "mediaId")
        if media_id is None or read_flag(entry, "isDismissed"):
            continue
        places[media_id] = Watched(
            position_seconds=read_number(entry, "positionSeconds") or 0.0,
            duration_seconds=read_number(entry, "durationSeconds") or 0.0,
            is_finished=read_flag(entry, "isFinished"),
            updated_at=read_text(entry, "updatedAt") or "",
        )
    return places
