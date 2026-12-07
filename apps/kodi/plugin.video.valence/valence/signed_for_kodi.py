from __future__ import annotations

import urllib.parse

from valence.account import Account
from valence.user_agent import user_agent


def signed_for_kodi(address: str, account: Account) -> str:
    """An address on the server with the session's token attached.

    The token goes the way Kodi's player and picture loader send headers.

    Args:
        address: The whole address on the server.
        account: The session to send.

    Returns:
        The address followed by the headers Kodi sends with it.
    """
    headers = {"Authorization": f"Bearer {account.token}", "User-Agent": user_agent()}
    return address + "|" + urllib.parse.urlencode(headers, quote_via=urllib.parse.quote)
