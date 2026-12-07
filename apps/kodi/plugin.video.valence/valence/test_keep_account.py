from __future__ import annotations

import json
import os
import stat
import sys

from valence.account import Account
from valence.keep_account import keep_account


def test_keeps_the_sign_in_for_kodis_user_only(kodi):
    keep_account(Account(server="http://v", token="t", profile_id="ada", profile_name="Ada"))

    kept = kodi.data / "account.json"
    assert json.loads(kept.read_text(encoding="utf-8")) == {
        "server": "http://v",
        "token": "t",
        "profileId": "ada",
        "profileName": "Ada",
    }
    if sys.platform != "win32":
        assert stat.S_IMODE(os.stat(kept).st_mode) == 0o600
