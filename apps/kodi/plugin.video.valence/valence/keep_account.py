from __future__ import annotations

import json
import os

from valence.account import Account
from valence.account_file import account_file

_ONLY_KODI_READS_IT = 0o600


def keep_account(account: Account) -> None:
    """Keeps the server and session this Kodi signed in with, readable by Kodi's own user only."""
    path = account_file()
    written = path + ".writing"
    kept = {
        "server": account.server,
        "token": account.token,
        "profileId": account.profile_id,
        "profileName": account.profile_name,
    }
    handle = os.open(written, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, _ONLY_KODI_READS_IT)
    with os.fdopen(handle, "w", encoding="utf-8") as file:
        json.dump(kept, file)
    os.replace(written, path)
