from __future__ import annotations

import contextlib
import os

from valence.account_file import account_file


def forget_account() -> None:
    """Forgets the server and session this Kodi kept."""
    with contextlib.suppress(FileNotFoundError):
        os.remove(account_file())
