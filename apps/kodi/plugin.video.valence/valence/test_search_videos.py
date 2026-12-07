from __future__ import annotations

from valence.search_videos import search_videos


def test_finds_films_and_programmes_by_the_words_typed(kodi, valence, signed_in):
    kodi.inputs.append(" ted ")
    valence.answer("GET", "/api/libraries", (200, [{"id": "s", "kind": "shows"}]))
    valence.answer(
        "GET",
        "/api/library-items",
        (
            200,
            {
                "items": [
                    {"id": "f", "title": "Ted"},
                    {
                        "id": "e",
                        "title": "Pilot",
                        "seriesId": "ted",
                        "seriesTitle": "ted",
                        "libraryId": "s",
                    },
                ]
            },
        ),
    )
    valence.answer("GET", "/api/progress", (200, {"progress": []}))

    search_videos(1, {})

    assert kodi.folder.labels == ["Ted", "ted"]
    assert "go=seasons&library=s&show=ted" in kodi.folder.entries[1][0]
    asked = valence.asked_for("GET", "/api/library-items")[0]
    assert (asked.query["search"], asked.query["shows"]) == ("ted", "once")


def test_finds_nothing_where_nothing_was_typed(kodi, valence, signed_in):
    search_videos(1, {})

    assert kodi.folder.succeeded is False
    assert valence.asked == []
