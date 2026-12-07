from __future__ import annotations

from valence.mark_watched import mark_watched


def test_saves_it_as_watched_to_the_end_and_freshens_the_list(kodi, valence, signed_in):
    valence.answer("PUT", "/api/media/a b/progress", (204, None))

    mark_watched(1, {"id": "a b", "duration": "600"})

    assert valence.asked[0].body == {
        "positionSeconds": 600.0,
        "durationSeconds": 600.0,
        "isFinished": True,
    }
    assert kodi.builtins == ["Container.Refresh"]


def test_leaves_the_list_where_the_server_refused(kodi, valence, signed_in):
    valence.answer("PUT", "/api/media/a/progress", (403, {"error": "No."}))

    mark_watched(1, {"id": "a"})

    assert kodi.builtins == []
    assert kodi.notifications == ["No."]
