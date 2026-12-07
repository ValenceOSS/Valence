from __future__ import annotations

from valence.route import route


def test_shows_home_where_nothing_in_particular_was_asked_for(kodi):
    route(["plugin://plugin.video.valence/", "3", ""])

    assert kodi.folder.labels == ["screens.profileGate.signIn"]


def test_answers_the_page_asked_for(kodi):
    route(["plugin://plugin.video.valence/", "3", "?go=track&id=t"])

    assert kodi.folder.resolved is not None
    assert kodi.folder.resolved[0] is False
