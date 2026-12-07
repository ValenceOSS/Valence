from __future__ import annotations

from valence.season_label import season_label


def test_uses_the_seasons_own_name():
    assert season_label(2, "The Second Coming") == "The Second Coming"


def test_names_specials_and_numbered_seasons():
    assert season_label(0, None) == "common.specials"
    assert season_label(3, None) == "common.seasonSeasonNumber"


def test_calls_a_season_with_no_number_episodes():
    assert season_label(None, "") == "common.episodes"
