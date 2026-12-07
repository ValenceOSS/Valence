from __future__ import annotations

import xbmcgui

_SHOWN_FOR_MS = 5000


def tell(text: str) -> None:
    """Shows a short note in the corner of Kodi's screen."""
    xbmcgui.Dialog().notification("Valence", text, xbmcgui.NOTIFICATION_INFO, _SHOWN_FOR_MS)
