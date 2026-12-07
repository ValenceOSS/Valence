from __future__ import annotations

import xbmcgui

from valence.describe_video import describe_video
from valence.watched import Watched

FILM = {
    "title": "Alien",
    "sortTitle": "Alien",
    "year": 1979,
    "releaseDate": "1979-05-25T00:00:00Z",
    "addedAt": "2026-01-02T03:04:05.000Z",
    "genres": ["Horror"],
    "rating": 8.5,
    "durationSeconds": 7020,
    "externalId": "348",
    "overview": "A crew meets something.",
    "tagline": "In space no one can hear you scream.",
    "certification": "18",
}


def test_fills_in_what_kodi_shows_about_a_film():
    listed = xbmcgui.ListItem("Alien")

    describe_video(listed, FILM, "movie", None)

    values = listed.video.values
    assert values["MediaType"] == "movie"
    assert values["Year"] == 1979
    assert values["Premiered"] == "1979-05-25"
    assert values["DateAdded"] == "2026-01-02 03:04:05"
    assert values["Plot"] == "A crew meets something."
    assert values["TagLine"] == "In space no one can hear you scream."
    assert values["Mpaa"] == "18"
    assert values["UniqueIDs"] == ({"tmdb": "348"}, "tmdb")
    assert values["Playcount"] == 0
    assert values["ResumePoint"] == (0.0, 7020.0)


def test_carries_on_from_valences_place_and_not_kodis():
    listed = xbmcgui.ListItem("Alien")
    place = Watched(position_seconds=600, duration_seconds=7000, is_finished=False, updated_at="")

    describe_video(listed, FILM, "movie", place)

    assert listed.video.values["ResumePoint"] == (600, 7000)


def test_counts_a_finished_one_as_played_from_the_start():
    listed = xbmcgui.ListItem("Ted")
    place = Watched(position_seconds=1800, duration_seconds=1800, is_finished=True, updated_at="")

    describe_video(
        listed, {"title": "Ted", "seasonNumber": 2, "episodeNumber": 1}, "episode", place
    )

    values = listed.video.values
    assert values["Playcount"] == 1
    assert values["ResumePoint"][0] == 0.0
    assert (values["Season"], values["Episode"]) == (2, 1)
    assert "UniqueIDs" not in values
