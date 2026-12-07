from __future__ import annotations

from valence.account import Account
from valence.ask_valence import ask_valence
from valence.body_of import body_of

_VIDEO_KINDS = ("movies", "shows", "anime")


def video_libraries(account: Account) -> list[object] | None:
    """The film and programme libraries the profile can see.

    Returns:
        The libraries, or None where the server couldn't say.
    """
    body = body_of(ask_valence(account.server, "GET", "/api/libraries", account=account))
    if body is None:
        return None
    if not isinstance(body, list):
        return []
    return [
        library
        for library in body
        if isinstance(library, dict) and library.get("kind") in _VIDEO_KINDS
    ]
