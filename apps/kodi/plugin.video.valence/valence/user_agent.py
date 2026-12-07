from __future__ import annotations

import xbmc
import xbmcaddon


def user_agent() -> str:
    """What this add-on calls itself in its requests: Kodi's version, then the add-on's."""
    kodi = xbmc.getInfoLabel("System.BuildVersion").split(" ")[0] or "0"
    addon = xbmcaddon.Addon().getAddonInfo("version")
    return f"Kodi/{kodi} (plugin.video.valence/{addon})"
