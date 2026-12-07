from __future__ import annotations

from valence.mark_unwatched import mark_unwatched


def test_forgets_where_the_profile_got_to(kodi, valence, signed_in):
    valence.answer("DELETE", "/api/media/a/progress", (204, None))

    mark_unwatched(1, {"id": "a"})

    assert len(valence.asked_for("DELETE", "/api/media/a/progress")) == 1
    assert kodi.builtins == ["Container.Refresh"]


def test_does_nothing_without_a_title(kodi, valence, signed_in):
    mark_unwatched(1, {})

    assert valence.asked == []
