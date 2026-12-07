from __future__ import annotations

from valence.show_continue_watching import show_continue_watching


def test_lists_what_was_started_the_latest_first(kodi, valence, signed_in):
    valence.answer(
        "GET",
        "/api/progress",
        (
            200,
            {
                "progress": [
                    {"mediaId": "old", "positionSeconds": 10, "updatedAt": "2026-01-01"},
                    {"mediaId": "new", "positionSeconds": 10, "updatedAt": "2026-06-01"},
                    {
                        "mediaId": "done",
                        "positionSeconds": 10,
                        "isFinished": True,
                        "updatedAt": "2026-07-01",
                    },
                    {"mediaId": "unstarted", "positionSeconds": 0, "updatedAt": "2026-08-01"},
                ]
            },
        ),
    )
    valence.answer("GET", "/api/libraries", (200, [{"id": "f", "kind": "movies"}]))
    valence.answer(
        "GET",
        "/api/library-items",
        (200, {"items": [{"id": "old", "title": "Old"}, {"id": "new", "title": "New"}]}),
    )

    show_continue_watching(1, {})

    assert kodi.folder.labels == ["New", "Old"]
    assert valence.asked_for("GET", "/api/library-items")[0].query["ids"] == "new,old"


def test_lists_nothing_without_asking_where_nothing_was_started(kodi, valence, signed_in):
    valence.answer("GET", "/api/progress", (200, {"progress": []}))

    show_continue_watching(1, {})

    assert kodi.folder.labels == []
    assert kodi.folder.succeeded is True
