from __future__ import annotations

from valence.find_items import find_items


def test_finds_across_every_library_the_profile_sees(valence, account):
    valence.answer(
        "GET",
        "/api/libraries",
        (200, [{"id": "f", "kind": "movies"}, {"id": "s", "kind": "shows"}]),
    )
    valence.answer("GET", "/api/library-items", (200, {"items": [{"id": "x"}]}))

    assert find_items(account, {"search": "alien"}) == [{"id": "x"}]
    asked = valence.asked_for("GET", "/api/library-items")[0]
    assert asked.query["libraryIds"] == "f,s"
    assert asked.query["search"] == "alien"


def test_finds_nothing_without_asking_where_there_are_no_libraries(valence, account):
    valence.answer("GET", "/api/libraries", (200, []))

    assert find_items(account, {"search": "alien"}) == []
    assert not valence.asked_for("GET", "/api/library-items")
