from __future__ import annotations

import json
import os

import xbmcaddon

_numbers: dict[str, int] = {}


def say(handler: str, values: dict[str, str] | None = None) -> str:
    """Says one of Valence's `kodi.*` strings in Kodi's language, with its gaps filled.

    Args:
        handler: The string's handler in Valence's strings.
        values: What fills each `{gap}` in it.

    Returns:
        The words to show.
    """
    if not _numbers:
        _numbers.update(_read_numbers())
    number = _numbers.get(handler)
    text = xbmcaddon.Addon().getLocalizedString(number) if number is not None else ""
    if not text:
        text = handler
    for gap, filling in (values or {}).items():
        text = text.replace("{" + gap + "}", filling)
    return text


def _read_numbers() -> dict[str, int]:
    """Reads which number Kodi knows each of the add-on's strings by, as the build numbered them."""
    path = os.path.join(xbmcaddon.Addon().getAddonInfo("path"), "resources", "strings.json")
    try:
        with open(path, encoding="utf-8") as file:
            found = json.load(file)
    except (OSError, ValueError):
        return {}
    if not isinstance(found, dict):
        return {}
    return {
        str(handler): number
        for handler, number in found.items()
        if isinstance(number, int) and not isinstance(number, bool)
    }
