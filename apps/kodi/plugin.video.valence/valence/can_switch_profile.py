from __future__ import annotations

from valence.account import Account
from valence.ask_valence import ask_valence
from valence.read_list import read_list

_QUICK_SECONDS = 4.0


def can_switch_profile(account: Account) -> bool:
    """Whether the account has another profile to switch to, as Valence's own apps decide.

    Returns:
        True where the server lists more than one profile, and False where it lists one or
        couldn't say.
    """
    answer = ask_valence(
        account.server, "GET", "/api/profiles", account=account, wait_seconds=_QUICK_SECONDS
    )
    if not 200 <= answer.status < 300:
        return False
    return len(read_list(answer.body, "profiles")) > 1
