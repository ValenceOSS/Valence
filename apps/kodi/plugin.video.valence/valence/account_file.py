from __future__ import annotations

import os

from valence.data_folder import data_folder


def account_file() -> str:
    """Where this Kodi keeps the server it signed in to and the session it holds there."""
    return os.path.join(data_folder(), "account.json")
