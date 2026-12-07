from __future__ import annotations

import urllib.parse

_PLUGIN = "plugin://plugin.video.valence/"


def plugin_url(go: str, **asked: str) -> str:
    """The address of one of the add-on's own pages or actions, as Kodi hands it back to the add-on.

    Args:
        go: Which page or action.
        asked: What it is about, such as the library or the title.

    Returns:
        The address.
    """
    return _PLUGIN + "?" + urllib.parse.urlencode({"go": go, **asked})
