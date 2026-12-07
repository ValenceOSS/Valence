from __future__ import annotations

from valence.account import Account
from valence.ask_valence import ask_valence
from valence.body_of import body_of


def read_show(account: Account, library_id: str, show_id: str) -> object | None:
    """A programme with its seasons and their episodes.

    Returns:
        The programme, or None where the server couldn't say.
    """
    return body_of(
        ask_valence(
            account.server, "GET", f"/api/libraries/{library_id}/shows/{show_id}", account=account
        )
    )
