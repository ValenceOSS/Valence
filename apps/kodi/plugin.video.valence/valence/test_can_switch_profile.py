from __future__ import annotations

from valence.can_switch_profile import can_switch_profile


def test_offers_a_switch_only_where_there_is_another_profile(valence, account):
    valence.answer("GET", "/api/profiles", (200, {"profiles": [{"id": "ada"}]}))
    assert can_switch_profile(account) is False

    valence.answer("GET", "/api/profiles", (200, {"profiles": [{"id": "ada"}, {"id": "kid"}]}))
    assert can_switch_profile(account) is True


def test_offers_no_switch_where_the_server_cannot_say(valence, account, kodi):
    valence.answer("GET", "/api/profiles", (500, None))

    assert can_switch_profile(account) is False
    assert kodi.notifications == []
