from __future__ import annotations

import xbmc

from valence.this_device_id import this_device_id

_SYSTEMS = (
    ("System.Platform.Android", "androidTv", "tv"),
    ("System.Platform.TVOS", "tvos", "tv"),
    ("System.Platform.IOS", "ios", None),
    ("System.Platform.WebOS", "webos", "tv"),
    ("System.Platform.OSX", "macos", None),
    ("System.Platform.Windows", "windows", None),
    ("System.Platform.Linux", "linux", None),
)

_LONGEST_NAME = 80


def device_hints() -> dict[str, str]:
    """What this Kodi tells Valence about itself, so it shows as Kodi under its own name."""
    hints = {"id": this_device_id(), "app": "kodi"}
    for condition, system, form in _SYSTEMS:
        if xbmc.getCondVisibility(condition):
            hints["system"] = system
            if form is not None:
                hints["form"] = form
            break
    name = xbmc.getInfoLabel("System.FriendlyName").strip()[:_LONGEST_NAME].strip()
    if name:
        hints["name"] = name
    return hints
