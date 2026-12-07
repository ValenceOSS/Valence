from __future__ import annotations

import xbmc

from valence.choose_profile import choose_profile
from valence.read_account import read_account


def switch_profile(handle: int, asked: dict[str, str]) -> None:
    """Asks who is watching now and shows their libraries."""
    account = read_account()
    if account is not None and choose_profile(account) is not None:
        xbmc.executebuiltin("Container.Refresh")
