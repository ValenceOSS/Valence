from __future__ import annotations

from valence.account import Account
from valence.read_account import read_account


def test_reads_the_kept_sign_in(signed_in, valence):
    assert read_account() == Account(
        server=valence.address, token="a-token", profile_id="ada", profile_name="Ada"
    )


def test_reads_nothing_where_this_kodi_has_not_signed_in():
    assert read_account() is None


def test_reads_nothing_where_the_kept_sign_in_is_broken(kodi):
    (kodi.data / "account.json").write_text('{"server": "http://v"}', encoding="utf-8")
    assert read_account() is None
    (kodi.data / "account.json").write_text("not json", encoding="utf-8")
    assert read_account() is None
