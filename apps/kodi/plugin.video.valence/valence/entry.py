from __future__ import annotations

from dataclasses import dataclass

import xbmcgui


@dataclass(frozen=True)
class Entry:
    url: str
    listed: xbmcgui.ListItem
    is_folder: bool
