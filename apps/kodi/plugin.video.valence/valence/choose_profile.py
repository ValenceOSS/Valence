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

UNDERSTANDS = ["pin", "newPinWithPassword"]


def choose_profile(account: Account) -> Account | None:
    """Asks which of the account's profiles is watching, and keeps the choice.

    A profile with a PIN is entered with it, on Kodi's number pad. A profile that needs a PIN
    before it can be chosen is given one, with the account's password, whether the list or the
    server says so. An account with one profile and no PIN is that profile without asking.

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
    if len(profiles) == 1 and not _is_locked(profiles[0]):
        chosen = profiles[0]
    else:
        labels = [_label_of(profile) for profile in profiles]
        picked = dialog.select(say("common.whoIsWatching"), labels)
        if picked < 0:
            return None
        chosen = profiles[picked]
    profile_id = read_text(chosen, "id") or ""
    name = read_text(chosen, "name") or ""
    sent: dict[str, str] | None = {}
    if read_flag(chosen, "needsAPin"):
        sent = _ask_password_and_new_pin(dialog, name)
    elif read_flag(chosen, "hasPin"):
        pin = _ask_pin(dialog, say("screens.householdProfiles.pinForName", {"name": name}))
        sent = {"pin": pin} if pin else None
    if sent is None:
        return None
    path = f"/api/profiles/{urllib.parse.quote(profile_id)}/choose"
    answer = ask_valence(
        account.server, "POST", path, account=account, body={**sent, "understands": UNDERSTANDS}
    )
    if not 200 <= answer.status < 300 and read_text(answer.body, "needs") == "newPinWithPassword":
        again = _ask_password_and_new_pin(dialog, name)
        if again is None:
            return None
        answer = ask_valence(
            account.server,
            "POST",
            path,
            account=account,
            body={**again, "understands": UNDERSTANDS},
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


def _is_locked(profile: object) -> bool:
    """Whether a profile can't be chosen without a PIN, its own or a new one."""
    return read_flag(profile, "hasPin") or read_flag(profile, "needsAPin")


def _label_of(profile: object) -> str:
    """How a profile is listed among those to choose from, saying whether it has or needs a PIN."""
    name = read_text(profile, "name") or ""
    if read_flag(profile, "needsAPin"):
        return say("kodi.profiles.namePinSetupRequired", {"name": name})
    if read_flag(profile, "hasPin"):
        return say("kodi.profiles.nameWithAPin", {"name": name})
    return name


def _ask_pin(dialog: xbmcgui.Dialog, heading: str) -> str:
    """Asks for a PIN on Kodi's number pad, hiding the digits as they are typed.

    Returns:
        The digits typed, or nothing where it was given up.
    """
    return dialog.numeric(0, heading, bHiddenInput=True)


def _ask_new_pin(dialog: xbmcgui.Dialog) -> dict[str, str] | None:
    """Asks for a new PIN twice, as the other apps do.

    Returns:
        The new PIN to send, or None where it was given up or typed differently the second time.
    """
    first = _ask_pin(dialog, say("screens.whoIsWatching.newPin"))
    if not first:
        return None
    second = _ask_pin(dialog, say("screens.whoIsWatching.typeThePinAgain"))
    if not second:
        return None
    if first != second:
        dialog.ok(say("common.whoIsWatching"), say("screens.whoIsWatching.thosePinsDoNotMatch"))
        return None
    return {"newPin": first}


def _ask_password_and_new_pin(dialog: xbmcgui.Dialog, name: str) -> dict[str, str] | None:
    """Asks for the account's password and a new PIN, to set a PIN a profile is waiting for.

    Returns:
        The password and new PIN to send, or None where either was given up.
    """
    dialog.ok(
        say("common.whoIsWatching"),
        say("screens.whoIsWatching.enterThePasswordToChoose", {"name": name}),
    )
    password = dialog.input(
        say("common.password"),
        type=xbmcgui.INPUT_ALPHANUM,
        option=xbmcgui.ALPHANUM_HIDE_INPUT,
    )
    if not password:
        return None
    new_pin = _ask_new_pin(dialog)
    if new_pin is None:
        return None
    return {"password": password, **new_pin}
