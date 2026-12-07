from __future__ import annotations

from valence.every_page import every_page


def test_reads_page_after_page_until_the_listing_ends(valence, account):
    films = [{"id": str(number)} for number in range(5)]
    valence.answer(
        "GET",
        "/api/films",
        lambda asked: (
            200,
            {
                "items": films[int(asked.query["offset"]) :][: int(asked.query["limit"])],
                "total": 5,
            },
        ),
    )

    found = every_page(account, "/api/films", "items", 2, {"order": "title"})

    assert found == films
    assert [each.query["offset"] for each in valence.asked] == ["0", "2", "4"]
    assert valence.asked[0].query["order"] == "title"


def test_reads_nothing_where_a_page_fails(valence, account):
    valence.answer("GET", "/api/films", (500, None))

    assert every_page(account, "/api/films", "items", 2) is None
