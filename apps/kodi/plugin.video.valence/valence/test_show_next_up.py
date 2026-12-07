from __future__ import annotations

from valence.show_next_up import show_next_up


def test_lists_each_programmes_next_episode(kodi, valence, signed_in):
    valence.answer(
        "GET",
        "/api/up-next",
        (200, {"episodes": [{"episode": {"id": "e", "title": "Back", "seriesId": "s"}}]}),
    )
    valence.answer("GET", "/api/progress", (200, {"progress": []}))

    show_next_up(1, {})

    assert kodi.folder.labels == ["Back"]
    assert kodi.folder.content == "episodes"
