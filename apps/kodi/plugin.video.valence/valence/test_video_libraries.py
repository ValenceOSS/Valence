from __future__ import annotations

from valence.video_libraries import video_libraries


def test_keeps_the_film_and_programme_libraries(valence, account):
    valence.answer(
        "GET",
        "/api/libraries",
        (
            200,
            [
                {"id": "f", "kind": "movies"},
                {"id": "m", "kind": "music"},
                {"id": "a", "kind": "anime"},
            ],
        ),
    )

    assert [each["id"] for each in video_libraries(account)] == ["f", "a"]


def test_reads_nothing_where_the_server_cannot_say(valence, account):
    valence.answer("GET", "/api/libraries", (500, None))

    assert video_libraries(account) is None
