from __future__ import annotations

from valence.account_file import account_file


def test_lives_in_the_add_ons_own_folder(kodi):
    assert account_file() == str(kodi.data / "account.json")
