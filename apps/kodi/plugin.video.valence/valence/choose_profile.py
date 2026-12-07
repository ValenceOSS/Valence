from __future__ import annotations

import urllib.parse

import xbmcgui

from valence.account import Account
from valence.ask_valence import ask_valence
from valence.body_of import body_of
from valence.keep_account import keep_account
from valence.read_flag import read_flag
from valence.read_list import read_list
from valence.read_text import read_text
from valence.say import say


def choose_profile(account: Account) -> Account | None:
    """Asks which of the account's profiles is watching, and keeps the choice.

    A profile with a PIN is entered with it. An account with one profile and no PIN is that
    profile without asking.

    Returns:
        The account as the chosen profile, or None where nobody was chosen.
    """
    body = body_of(ask_valence(account.server, "GET", "/api/profiles", account=account))
    profiles = [
        profile
        for profile in read_list(body, "profiles")
        if read_text(profile, "id") and read_text(profile, "name")
    ]
    if not profiles:
        return None
    dialog = xbmcgui.Dialog()
    if len(profiles) == 1 and not read_flag(profiles[0], "hasPin"):
        chosen = profiles[0]
    else:
        labels = [
            say("kodi.profiles.nameWithAPin", {"name": read_text(profile, "name") or ""})
            if read_flag(profile, "hasPin")
            else read_text(profile, "name") or ""
            for profile in profiles
        ]
        picked = dialog.select(say("common.whoIsWatching"), labels)
        if picked < 0:
            return None
        chosen = profiles[picked]
    profile_id = read_text(chosen, "id") or ""
    name = read_text(chosen, "name") or ""
    sent: dict[str, str] = {}
    if read_flag(chosen, "hasPin"):
        pin = dialog.input(
            say("screens.householdProfiles.pinForName", {"name": name}),
            type=xbmcgui.INPUT_ALPHANUM,
            option=xbmcgui.ALPHANUM_HIDE_INPUT,
        )
        if not pin:
            return None
        sent["pin"] = pin
    answer = ask_valence(
        account.server,
        "POST",
        f"/api/profiles/{urllib.parse.quote(profile_id)}/choose",
        account=account,
        body=sent,
    )
    if not 200 <= answer.status < 300:
        dialog.ok(
            say("common.whoIsWatching"),
            read_text(answer.body, "error")
            or read_text(answer.body, "message")
            or say("kodi.profiles.thatProfileCouldNotBeChosen"),
        )
        return None
    chosen_account = Account(
        server=account.server, token=account.token, profile_id=profile_id, profile_name=name
    )
    keep_account(chosen_account)
    return chosen_account
