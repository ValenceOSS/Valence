from __future__ import annotations

import contextlib
import os
import time

import xbmc
import xbmcgui

from valence.account import Account
from valence.ask_valence import ask_valence
from valence.choose_profile import choose_profile
from valence.data_folder import data_folder
from valence.keep_account import keep_account
from valence.png_of import png_of
from valence.qr_code import qr_code
from valence.reachable_address import reachable_address
from valence.read_account import read_account
from valence.read_list import read_list
from valence.read_text import read_text
from valence.read_whole import read_whole
from valence.say import say
from valence.server_address_of import server_address_of
from valence.sign_in_window import SignInWindow

_CLIENT = "valence-kodi"

_DEVICE_GRANT = "urn:ietf:params:oauth:grant-type:device_code"

_SLOWER_BY_SECONDS = 5

_STEP_SECONDS = 0.5

_QR_SCALE = 10

_QR_BORDER = 4

_QR_ROUNDING = 2 * _QR_SCALE


def sign_in(handle: int, asked: dict[str, str]) -> None:
    """Signs this Kodi in with a code approved on a phone or computer, then asks who's watching."""
    dialog = xbmcgui.Dialog()
    heading = say("kodi.signIn.signInToValence")
    kept = read_account()
    typed = dialog.input(
        say("client.session.readServerAddress.enterTheAddressOfYourValence"),
        defaultt=kept.server if kept else "http://",
    )
    server = server_address_of(typed)
    if server is None:
        return
    about = ask_valence(server, "GET", "/api/about")
    if about.status == 0:
        dialog.ok(heading, say("common.valenceCouldNotBeReached"))
        return
    if read_text(about.body, "version") is None and not read_list(about.body, "features"):
        dialog.ok(heading, say("kodi.signIn.noValenceServerThere"))
        return
    code = ask_valence(server, "POST", "/api/auth/device/code", body={"client_id": _CLIENT})
    device_code = read_text(code.body, "device_code")
    user_code = read_text(code.body, "user_code")
    if device_code is None or user_code is None:
        dialog.ok(heading, say("kodi.signIn.noCodeCameBack"))
        return
    issued = read_text(code.body, "verification_uri") or server
    complete = read_text(code.body, "verification_uri_complete") or issued
    qr = _qr_picture(reachable_address(complete, server), user_code)
    window = SignInWindow.showing(_typeable(reachable_address(issued, server)), user_code, qr)
    try:
        token = _wait_for_approval(
            server,
            device_code,
            window,
            read_whole(code.body, "interval") or 5,
            read_whole(code.body, "expires_in") or 600,
        )
    finally:
        if qr is not None:
            with contextlib.suppress(OSError):
                os.remove(qr)
    if token is None:
        return
    account = Account(server=server, token=token, profile_id=None, profile_name=None)
    keep_account(account)
    choose_profile(account)
    xbmc.executebuiltin("Container.Refresh")


def _typeable(address: str) -> str:
    """The address without `http://` and a trailing slash, which are noise read across a room."""
    for scheme in ("https://", "http://"):
        if address.startswith(scheme):
            address = address[len(scheme) :]
    return address.rstrip("/")


def _qr_picture(address: str, code: str) -> str | None:
    """Draws a QR code of the address into the add-on's folder.

    It is named for the code, so Kodi never shows an old one from its cache.

    Returns:
        Where the picture is, or None where the address is too long for a code or can't be saved.
    """
    dark = qr_code(address)
    if dark is None:
        return None
    path = os.path.join(data_folder(), f"sign-in-{code}.png")
    try:
        with open(path, "wb") as picture:
            picture.write(png_of(dark, _QR_SCALE, _QR_BORDER, _QR_ROUNDING))
    except OSError:
        return None
    return path


def _wait_for_approval(
    server: str, device_code: str, window: SignInWindow, interval: int, lasts: int
) -> str | None:
    """Shows the code and asks the server, at the rate it asked for, whether it was approved.

    It stops once it is, once it is refused, once it runs out, or when the person gives up.

    Returns:
        The session's token, or None where it wasn't approved.
    """
    dialog = xbmcgui.Dialog()
    heading = say("kodi.signIn.signInToValence")
    monitor = xbmc.Monitor()
    window.show()
    started = time.monotonic()
    try:
        while True:
            waited = 0.0
            while waited < interval:
                if window.is_closed or monitor.waitForAbort(_STEP_SECONDS):
                    return None
                waited += _STEP_SECONDS
                if time.monotonic() - started >= lasts:
                    window.close()
                    dialog.ok(heading, say("kodi.signIn.thatCodeHasExpired"))
                    return None
            answer = ask_valence(
                server,
                "POST",
                "/api/auth/device/token",
                body={
                    "grant_type": _DEVICE_GRANT,
                    "device_code": device_code,
                    "client_id": _CLIENT,
                },
            )
            token = read_text(answer.body, "access_token")
            if 200 <= answer.status < 300 and token:
                return token
            why = read_text(answer.body, "error")
            if why == "slow_down":
                interval += _SLOWER_BY_SECONDS
            elif why == "access_denied":
                window.close()
                dialog.ok(heading, say("kodi.signIn.signInWasDeclined"))
                return None
            elif why in ("expired_token", "invalid_grant"):
                window.close()
                dialog.ok(heading, say("kodi.signIn.thatCodeHasExpired"))
                return None
    finally:
        window.close()
