from __future__ import annotations


def read_list(found: object, key: str) -> list[object]:
    """Reads a field of an answer that should be a list.

    Returns:
        The list, or an empty one where the field is missing or isn't a list.
    """
    if not isinstance(found, dict):
        return []
    value = found.get(key)
    return list(value) if isinstance(value, list) else []
