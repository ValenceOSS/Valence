from __future__ import annotations

import xbmcvfs

_ADDON_DATA = "special://profile/addon_data/plugin.video.valence/"


def data_folder() -> str:
    """The folder Kodi keeps this add-on's own files in, made where it isn't there yet."""
    folder = xbmcvfs.translatePath(_ADDON_DATA)
    if not xbmcvfs.exists(folder):
        xbmcvfs.mkdirs(folder)
    return folder
