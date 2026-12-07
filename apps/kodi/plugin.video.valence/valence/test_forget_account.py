from __future__ import annotations

from valence.forget_account import forget_account


def test_forgets_the_kept_sign_in(kodi, signed_in):
    forget_account()

    assert not (kodi.data / "account.json").exists()


def test_is_fine_where_nothing_was_kept():
    forget_account()
