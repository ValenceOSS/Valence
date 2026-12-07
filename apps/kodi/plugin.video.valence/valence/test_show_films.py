from __future__ import annotations

from valence.show_films import show_films


def test_lists_a_librarys_films_with_their_details(kodi, valence, signed_in):
    valence.answer(
        "GET",
        "/api/libraries/f/items",
        (200, {"items": [{"id": "a", "title": "Alien"}], "total": 1}),
    )
    valence.answer("GET", "/api/progress", (200, {"progress": []}))

    show_films(1, {"library": "f"})

    assert kodi.folder.labels == ["Alien"]
    assert kodi.folder.content == "movies"
    asked = valence.asked_for("GET", "/api/libraries/f/items")[0]
    assert (asked.query["kind"], asked.query["details"]) == ("films", "full")


def test_fails_the_folder_where_the_server_cannot_say(kodi, valence, signed_in):
    valence.answer("GET", "/api/libraries/f/items", (500, None))

    show_films(1, {"library": "f"})

    assert kodi.folder.succeeded is False
