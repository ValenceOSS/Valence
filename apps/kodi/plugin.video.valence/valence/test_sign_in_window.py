from __future__ import annotations

import xbmcgui

from valence.sign_in_window import SignInWindow


def test_shows_the_address_code_and_qr_code(kodi):
    window = SignInWindow.showing("tv.example.com/device", "ABCD-EFGH", "sign-in-ABCD-EFGH.png")

    assert window.skin[0] == "valence-sign-in.xml"
    assert window.properties["code"] == "ABCD-EFGH"
    assert window.properties["qr"] == "sign-in-ABCD-EFGH.png"
    assert window.properties["where"] == "kodi.signIn.goToAndEnterThisCode"


def test_puts_the_focus_on_cancel():
    window = SignInWindow.showing("a", "b", None)

    window.onInit()

    assert window.focus == 2
    assert window.properties["qr"] == ""


def test_gives_up_on_cancel_or_back():
    pressed = SignInWindow.showing("a", "b", None)
    pressed.onClick(2)
    went_back = SignInWindow.showing("a", "b", None)
    went_back.onAction(xbmcgui.Action(xbmcgui.ACTION_NAV_BACK))
    moved = SignInWindow.showing("a", "b", None)
    moved.onAction(xbmcgui.Action(1))

    assert (pressed.is_closed, went_back.is_closed, moved.is_closed) == (True, True, False)
