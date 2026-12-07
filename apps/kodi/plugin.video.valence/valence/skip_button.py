from __future__ import annotations

import xbmcaddon
import xbmcgui

_BUTTON = 1
_BACK_ACTIONS = (xbmcgui.ACTION_NAV_BACK, xbmcgui.ACTION_PREVIOUS_MENU)


class SkipButton(xbmcgui.WindowXMLDialog):
    def __init__(self, *skin: str) -> None:
        """Kodi's dialog for the button, made from its skin file; use `saying` to make one."""
        super().__init__(*skin)
        self.is_pressed = False

    @classmethod
    def saying(cls, label: str) -> SkipButton:
        """A button in the corner of the picture, over an intro or a recap, that skips to its end.

        Args:
            label: What the button says.

        Returns:
            The button, not shown yet.
        """
        button = cls("valence-skip.xml", xbmcaddon.Addon().getAddonInfo("path"), "default", "1080i")
        button.setProperty("label", label)
        return button

    def onClick(self, control_id: int) -> None:  # noqa: N802 - Kodi names this callback
        """Remembers that the button was pressed and takes it away."""
        if control_id == _BUTTON:
            self.is_pressed = True
            self.close()

    def onAction(self, action: xbmcgui.Action) -> None:  # noqa: N802 - Kodi names this callback
        """Takes the button away when somebody goes back."""
        if action.getId() in _BACK_ACTIONS:
            self.close()
