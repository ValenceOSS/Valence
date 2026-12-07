from __future__ import annotations

from valence.sign_out import sign_out


def test_signs_out_on_the_server_and_here_once_confirmed(kodi, valence, signed_in):
    kodi.yeses.append(True)
    valence.answer("POST", "/api/auth/sign-out", (200, {}))

    sign_out(1, {})

    assert len(valence.asked_for("POST", "/api/auth/sign-out")) == 1
    assert not (kodi.data / "account.json").exists()
    assert kodi.builtins == ["Container.Refresh"]


def test_stays_signed_in_where_it_is_not_confirmed(kodi, valence, signed_in):
    sign_out(1, {})

    assert valence.asked == []
    assert (kodi.data / "account.json").exists()
