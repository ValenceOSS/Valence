from __future__ import annotations

import os
import uuid

from valence.data_folder import data_folder


def this_device_id() -> str:
    """The name this Kodi goes by to Valence, made once and kept so it stays the same device."""
    path = os.path.join(data_folder(), "device-id")
    try:
        with open(path, encoding="utf-8") as kept:
            found = kept.read().strip()
    except OSError:
        found = ""
    if 8 <= len(found) <= 64 and found.replace("-", "").isalnum():
        return found
    made = uuid.uuid4().hex
    with open(path, "w", encoding="utf-8") as file:
        file.write(made)
    return made
