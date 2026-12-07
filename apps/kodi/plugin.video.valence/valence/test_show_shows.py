from __future__ import annotations

from valence.show_shows import show_shows


def test_lists_programmes_by_title_leaving_out_a_leading_the(kodi, valence, signed_in):
    valence.answer(
        "GET",
        "/api/libraries/s/shows",
        (
            200,
            {
                "shows": [
                    {"id": "1", "title": "The Wire"},
                    {"id": "2", "title": "Bones"},
                    {"id": "3", "title": "ted"},
                ]
            },
        ),
    )

    show_shows(1, {"library": "s"})

    assert kodi.folder.labels == ["Bones", "ted", "The Wire"]
    assert kodi.folder.content == "tvshows"


def test_lists_an_anime_librarys_films_after_its_programmes(kodi, valence, signed_in):
    valence.answer(
        "GET", "/api/libraries/a/shows", (200, {"shows": [{"id": "1", "title": "Naruto"}]})
    )
    valence.answer(
        "GET",
        "/api/libraries/a/items",
        (200, {"items": [{"id": "f", "title": "Akira"}], "total": 1}),
    )
    valence.answer("GET", "/api/progress", (200, {"progress": []}))

    show_shows(1, {"library": "a", "kind": "anime"})

    assert kodi.folder.labels == ["Naruto", "Akira"]
