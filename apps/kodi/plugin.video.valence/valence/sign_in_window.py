from __future__ import annotations

import os

import xbmcaddon
import xbmcgui

from valence.say import say

_CANCEL = 2
_BACK_ACTIONS = (xbmcgui.ACTION_NAV_BACK, xbmcgui.ACTION_PREVIOUS_MENU)


class SignInWindow(xbmcgui.WindowXMLDialog):
    def __init__(self, *skin: str) -> None:
        """Kodi's window for signing in, made from its skin file; use `showing` to make one."""
        super().__init__(*skin)
        self.is_closed = False

    @classmethod
    def showing(cls, address: str, code: str, qr: str | None) -> SignInWindow:
        """The window that shows the code to approve, and a QR code that opens it on a phone.

        Args:
            address: Where to go to type the code, as short as it can be said.
            code: The code to type.
            qr: The QR code's picture, or None where there isn't one.

        Returns:
            The window, not shown yet.
        """
        path = xbmcaddon.Addon().getAddonInfo("path")
        window = cls("valence-sign-in.xml", path, "default", "1080i")
        window.setProperty("icon", os.path.join(path, "resources", "icon.png"))
        window.setProperty("heading", say("kodi.signIn.signInToValence"))
        window.setProperty("scan", say("common.openThisOnYourPhone"))
        window.setProperty("where", say("kodi.signIn.goToAndEnterThisCode", {"address": address}))
        window.setProperty("code", code)
        window.setProperty("waiting", say("screens.televisionHandoff.waitingForYouToSayYes"))
        window.setProperty("cancel", say("common.cancel"))
        window.setProperty("qr", qr or "")
        return window

    def onInit(self) -> None:  # noqa: N802 - Kodi names this callback
        """Puts the focus on Cancel, so a remote's OK gives up without a step to reach it."""
        self.setFocusId(_CANCEL)

    def onClick(self, control_id: int) -> None:  # noqa: N802 - Kodi names this callback
        """Gives up on signing in when Cancel is pressed."""
        if control_id == _CANCEL:
            self.is_closed = True
            self.close()

    def onAction(self, action: xbmcgui.Action) -> None:  # noqa: N802 - Kodi names this callback
        """Gives up on signing in when somebody goes back."""
        if action.getId() in _BACK_ACTIONS:
            self.is_closed = True
            self.close()
