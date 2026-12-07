from __future__ import annotations


def read_flag(found: object, key: str) -> bool:
    """Reads a field of an answer that should be true or false, counting anything else as false."""
    if not isinstance(found, dict):
        return False
    return found.get(key) is True
