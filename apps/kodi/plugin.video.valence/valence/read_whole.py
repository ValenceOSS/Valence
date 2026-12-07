from __future__ import annotations


def read_whole(found: object, key: str) -> int | None:
    """Reads a field of an answer that should be a whole number.

    Returns:
        The number, or None where the field is missing or isn't a whole number.
    """
    if not isinstance(found, dict):
        return None
    value = found.get(key)
    if isinstance(value, bool) or not isinstance(value, int):
        return None
    return value
