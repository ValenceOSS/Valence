from __future__ import annotations


def read_number(found: object, key: str) -> float | None:
    """Reads a field of an answer that should be a number.

    Returns:
        The number, or None where the field is missing or isn't a number.
    """
    if not isinstance(found, dict):
        return None
    value = found.get(key)
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        return None
    return float(value)
