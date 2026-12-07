from __future__ import annotations

import json

from valence.account import Account
from valence.account_file import account_file
from valence.read_text import read_text


def read_account() -> Account | None:
    """The server and session this Kodi keeps, or None where it hasn't signed in."""
    try:
        with open(account_file(), encoding="utf-8") as kept:
            found = json.load(kept)
    except (OSError, ValueError):
        return None
    server = read_text(found, "server")
    token = read_text(found, "token")
    if server is None or token is None:
        return None
    return Account(
        server=server,
        token=token,
        profile_id=read_text(found, "profileId"),
        profile_name=read_text(found, "profileName"),
    )
