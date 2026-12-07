from __future__ import annotations

from valence.tell import tell


def test_shows_a_note_in_the_corner(kodi):
    tell("Intro skipped")

    assert kodi.notifications == ["Intro skipped"]
