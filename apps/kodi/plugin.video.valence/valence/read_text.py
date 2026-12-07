from __future__ import annotations


def read_text(found: object, key: str) -> str | None:
    """Reads a field of an answer that should be text.

    Returns:
        The text, or None where the field is missing or isn't text.
    """
    if not isinstance(found, dict):
        return None
    value = found.get(key)
    return value if isinstance(value, str) else None
