from __future__ import annotations

import xbmc
import xbmcgui

from valence.ask_valence import ask_valence
from valence.forget_account import forget_account
from valence.read_account import read_account
from valence.say import say


def sign_out(handle: int, asked: dict[str, str]) -> None:
    """Signs this Kodi out once the person confirms, ending its session on the server too."""
    account = read_account()
    if account is None:
        return
    if not xbmcgui.Dialog().yesno(say("common.signOut"), say("kodi.signOut.signThisKodiOut")):
        return
    ask_valence(account.server, "POST", "/api/auth/sign-out", account=account, body={})
    forget_account()
    xbmc.executebuiltin("Container.Refresh")
