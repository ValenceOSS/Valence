from __future__ import annotations

from valence.show_seasons import show_seasons

TWO_SEASONS = {
    "title": "ted",
    "seasons": [
        {"seasonNumber": 1, "episodes": [{"id": "a"}, {"id": "b"}]},
        {"seasonNumber": 2, "episodes": [{"id": "c"}]},
    ],
    "shape": [{"seasonNumber": 1, "name": "Season One", "overview": "It begins."}],
}


def test_lists_seasons_with_how_much_of_each_is_watched(kodi, valence, signed_in):
    valence.answer("GET", "/api/libraries/l/shows/s", (200, TWO_SEASONS))
    valence.answer(
        "GET", "/api/progress", (200, {"progress": [{"mediaId": "a", "isFinished": True}]})
    )

    show_seasons(1, {"library": "l", "show": "s"})

    assert kodi.folder.labels == ["Season One", "common.seasonSeasonNumber"]
    first = kodi.folder.entries[0][1]
    assert first.properties["WatchedEpisodes"] == "1"
    assert first.video.values["Plot"] == "It begins."
    assert "season=2" in kodi.folder.entries[1][0]


def test_goes_straight_to_the_episodes_of_a_programme_with_one_season(kodi, valence, signed_in):
    one = {
        "title": "ted",
        "seasons": [{"seasonNumber": 1, "episodes": [{"id": "a", "title": "Pilot"}]}],
    }
    valence.answer("GET", "/api/libraries/l/shows/s", (200, one))
    valence.answer("GET", "/api/progress", (200, {"progress": []}))

    show_seasons(1, {"library": "l", "show": "s"})

    assert kodi.folder.labels == ["Pilot"]
    assert kodi.folder.content == "episodes"
