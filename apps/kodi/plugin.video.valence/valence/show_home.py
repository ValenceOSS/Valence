from __future__ import annotations

import xbmcplugin

from valence.can_switch_profile import can_switch_profile
from valence.entry import Entry
from valence.fill_folder import fill_folder
from valence.menu_entry import menu_entry
from valence.plugin_url import plugin_url
from valence.read_account import read_account
from valence.read_text import read_text
from valence.say import say
from valence.video_libraries import video_libraries

_GO_FOR_KIND = {
    "movies": ("films", "films"),
    "shows": ("shows", "shows"),
    "anime": ("shows", "shows"),
}


def show_home(handle: int, asked: dict[str, str]) -> None:
    """The add-on's first page: signing in, or the profile's libraries and other ways in."""
    account = read_account()
    if account is None:
        _offer_sign_in(handle)
        return
    if account.profile_id is None:
        _offer_choosing(handle)
        return
    entries: list[Entry] = []
    if asked.get("content_type") == "audio":
        entries += [
            menu_entry(say("common.albums"), plugin_url("albums"), "music"),
            menu_entry(say("common.artists"), plugin_url("artists"), "artists"),
            menu_entry(say("common.searchMusic"), plugin_url("search_music"), "search"),
        ]
    else:
        libraries = video_libraries(account)
        if libraries is None and read_account() is None:
            _offer_sign_in(handle)
            return
        if libraries is None:
            xbmcplugin.endOfDirectory(handle, succeeded=False)
            return
        entries += [
            menu_entry(say("common.continueWatching"), plugin_url("continue"), "resume"),
            menu_entry(say("common.nextUp"), plugin_url("next_up"), "next"),
        ]
        for library in libraries:
            library_id = read_text(library, "id")
            kind = read_text(library, "kind") or ""
            if library_id is None or kind not in _GO_FOR_KIND:
                continue
            go, icon = _GO_FOR_KIND[kind]
            entries.append(
                menu_entry(
                    read_text(library, "name") or "",
                    plugin_url(go, library=library_id, kind=kind),
                    icon,
                )
            )
        entries.append(menu_entry(say("common.search"), plugin_url("search"), "search"))
    if can_switch_profile(account):
        entries.append(
            menu_entry(
                say("screens.appShell.switchProfile"),
                plugin_url("choose_profile"),
                "profile",
                is_folder=False,
                detail=account.profile_name or "",
            )
        )
    entries.append(_sign_out_entry())
    fill_folder(handle, entries, is_kept=False)


def _offer_choosing(handle: int) -> None:
    """The first page while nobody has said who's watching: choosing, or signing out."""
    choosing = menu_entry(
        say("common.whoIsWatching"), plugin_url("choose_profile"), "profile", is_folder=False
    )
    fill_folder(handle, [choosing, _sign_out_entry()], is_kept=False)


def _sign_out_entry() -> Entry:
    """The entry that signs this Kodi out."""
    return menu_entry(say("common.signOut"), plugin_url("sign_out"), "signOut", is_folder=False)


def _offer_sign_in(handle: int) -> None:
    """The first page while this Kodi isn't signed in: one way in."""
    fill_folder(
        handle,
        [
            menu_entry(
                say("screens.profileGate.signIn"), plugin_url("sign_in"), "signIn", is_folder=False
            )
        ],
        is_kept=False,
    )
