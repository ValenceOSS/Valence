from __future__ import annotations

import xbmcgui

from valence.skip_button import SkipButton


def test_says_what_it_skips():
    button = SkipButton.saying("Skip Intro")

    assert button.skin[0] == "valence-skip.xml"
    assert button.properties["label"] == "Skip Intro"


def test_remembers_it_was_pressed():
    button = SkipButton.saying("Skip Intro")

    button.onClick(1)

    assert (button.is_pressed, button.closes) == (True, 1)


def test_goes_away_unpressed_on_back():
    button = SkipButton.saying("Skip Intro")

    button.onAction(xbmcgui.Action(xbmcgui.ACTION_PREVIOUS_MENU))

    assert (button.is_pressed, button.closes) == (False, 1)
