from __future__ import annotations

import urllib.parse

from valence.account import Account
from valence.signed_for_kodi import signed_for_kodi


def test_sends_the_session_as_kodi_sends_headers():
    account = Account(server="http://v", token="a token", profile_id=None, profile_name=None)

    address, headers = signed_for_kodi("http://v/a.flac", account).split("|", 1)

    assert address == "http://v/a.flac"
    assert dict(urllib.parse.parse_qsl(headers))["Authorization"] == "Bearer a token"
    assert "%20" in headers
