from __future__ import annotations

from valence.account import Account
from valence.ask_valence import ask_valence
from valence.body_of import body_of
from valence.read_list import read_list
from valence.read_whole import read_whole

_MOST_PAGES = 100


def every_page(
    account: Account, path: str, field: str, page_size: int, query: dict[str, str] | None = None
) -> list[object] | None:
    """Reads a whole listing that Valence hands out a page at a time.

    Args:
        account: The session to ask as.
        path: The listing's address.
        field: The field each page holds its entries in.
        page_size: The most the listing hands out at once.
        query: What else to ask the listing for.

    Returns:
        Every entry, or None where a page couldn't be read.
    """
    found: list[object] = []
    for _page in range(_MOST_PAGES):
        asked = {**(query or {}), "limit": str(page_size), "offset": str(len(found))}
        body = body_of(ask_valence(account.server, "GET", path, account=account, query=asked))
        if body is None:
            return None
        entries = read_list(body, field)
        found.extend(entries)
        total = read_whole(body, "total")
        if len(entries) < page_size or (total is not None and len(found) >= total):
            break
    return found
