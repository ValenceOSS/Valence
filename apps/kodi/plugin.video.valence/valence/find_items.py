from __future__ import annotations

from valence.account import Account
from valence.ask_valence import ask_valence
from valence.body_of import body_of
from valence.read_list import read_list
from valence.read_text import read_text
from valence.video_libraries import video_libraries

_MOST = 200


def find_items(account: Account, query: dict[str, str]) -> list[object] | None:
    """Finds films and episodes across every library the profile can see.

    Args:
        account: The session to ask as.
        query: What to find them by, such as some words or a list of titles.

    Returns:
        What was found, or None where the server couldn't say.
    """
    libraries = video_libraries(account)
    if libraries is None:
        return None
    library_ids = [each for each in (read_text(library, "id") for library in libraries) if each]
    if not library_ids:
        return []
    asked = {**query, "libraryIds": ",".join(library_ids), "limit": str(_MOST)}
    body = body_of(
        ask_valence(account.server, "GET", "/api/library-items", account=account, query=asked)
    )
    return None if body is None else read_list(body, "items")
