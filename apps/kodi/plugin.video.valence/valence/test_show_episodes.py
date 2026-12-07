from __future__ import annotations

from valence.show_episodes import show_episodes

SHOW = {
    "seasons": [
        {
            "seasonNumber": 1,
            "episodes": [{"id": "a", "title": "Pilot", "episodeNumber": 1, "seriesId": "s"}],
        },
        {
            "seasonNumber": 2,
            "episodes": [{"id": "b", "title": "Back", "episodeNumber": 1, "seriesId": "s"}],
        },
    ],
    "shape": [{"seasonNumber": 2, "episodes": [{"episodeNumber": 1, "overview": "They return."}]}],
}


def test_lists_one_seasons_episodes_with_their_stories(kodi, valence, signed_in):
    valence.answer("GET", "/api/progress", (200, {"progress": []}))

    show_episodes(1, {"season": "2"}, SHOW)

    assert kodi.folder.labels == ["Back"]
    assert kodi.folder.entries[0][1].video.values["Plot"] == "They return."


def test_reads_the_programme_where_it_was_not_handed_over(kodi, valence, signed_in):
    valence.answer("GET", "/api/libraries/l/shows/s", (200, SHOW))
    valence.answer("GET", "/api/progress", (200, {"progress": []}))

    show_episodes(1, {"library": "l", "show": "s", "season": "1"})

    assert kodi.folder.labels == ["Pilot"]
