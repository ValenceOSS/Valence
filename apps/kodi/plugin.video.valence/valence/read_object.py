from __future__ import annotations


def read_object(found: object, key: str) -> dict[str, object]:
    """Reads a field of an answer that should be an object.

    Returns:
        The object, or an empty one where the field is missing or isn't an object.
    """
    if not isinstance(found, dict):
        return {}
    value = found.get(key)
    return {str(name): each for name, each in value.items()} if isinstance(value, dict) else {}
