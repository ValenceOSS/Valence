from __future__ import annotations

from valence.read_list import read_list


def read_texts(found: object, key: str) -> list[str]:
    """Reads a field of an answer that should be a list of text, keeping only the text in it."""
    return [each for each in read_list(found, key) if isinstance(each, str)]
