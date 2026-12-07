from __future__ import annotations

import json

import pytest
import xbmcgui

from valence.playback_watch import PlaybackWatch
from valence.playing_property import PLAYING_PROPERTY


@pytest.fixture
def watching(kodi, valence, signed_in):
    """A watch on a film Kodi has just started from the add-on, 100 seconds long."""

    def start(is_hls: bool = False, skips_intros: bool = False) -> PlaybackWatch:
        valence.answer(
            "GET",
            "/api/media/m/segments",
            (200, {"segments": [{"kind": "intro", "startSeconds": 0, "endSeconds": 28}]}),
        )
        valence.answer(
            "GET",
            "/api/profiles",
            (200, {"profiles": [{"id": "ada", "skipsIntros": skips_intros}]}),
        )
        xbmcgui.Window(10000).setProperty(
            PLAYING_PROPERTY,
            json.dumps(
                {"mediaId": "m", "sessionId": "s1", "isHls": is_hls, "durationSeconds": 100}
            ),
        )
        kodi.playing_file = f"{valence.address}/api/media/m/file"
        kodi.is_playing = True
        kodi.total_time = 100.0
        watch = PlaybackWatch()
        watch.onAVStarted()
        return watch

    return start


def _paths(valence, method: str) -> list[str]:
    return [each.path for each in valence.asked if each.method == method]


def test_starts_watching_what_the_add_on_played(kodi, valence, watching):
    watching()

    assert PLAYING_PROPERTY not in kodi.windows[10000]
    assert any(path.endswith("/heartbeat") for path in _paths(valence, "POST"))


def test_ignores_what_it_did_not_start(kodi, valence, signed_in):
    kodi.playing_file = "/home/me/film.mkv"
    xbmcgui.Window(10000).setProperty(
        PLAYING_PROPERTY, json.dumps({"mediaId": "m", "sessionId": "s"})
    )

    watch = PlaybackWatch()
    watch.onAVStarted()
    watch.tick()

    assert valence.asked == []


def test_saves_where_it_got_to_every_ten_seconds(kodi, valence, watching):
    watch = watching()
    kodi.time = 42.0

    for _ in range(10):
        watch.tick()

    [saved] = valence.asked_for("PUT", "/api/media/m/progress")
    assert saved.body == {"positionSeconds": 42.0, "durationSeconds": 100.0}


def test_keeps_a_stream_alive(kodi, valence, watching):
    watch = watching(is_hls=True)
    kodi.time = 40.0

    for _ in range(30):
        watch.tick()

    assert len(valence.asked_for("POST", "/api/playback/session/s1/heartbeat")) == 1


def test_saves_the_end_and_ends_the_session_when_it_plays_to_the_end(kodi, valence, watching):
    watch = watching()
    kodi.info_labels["Container.FolderPath"] = "plugin://plugin.video.valence/?go=films"

    watch.onPlayBackEnded()

    [saved] = valence.asked_for("PUT", "/api/media/m/progress")
    assert saved.body == {"positionSeconds": 100.0, "durationSeconds": 100.0}
    assert valence.asked_for("DELETE", "/api/playback/session/s1")
    assert any(path.endswith("/watching") for path in _paths(valence, "DELETE"))
    assert kodi.builtins == ["Container.Refresh"]


def test_skips_an_intro_where_the_profile_skips_them(kodi, watching):
    watch = watching(skips_intros=True)
    kodi.time = 3.0

    watch.tick()
    watch.tick()

    assert kodi.player_calls == [("seek", 28)]
    assert kodi.notifications == ["common.introSkipped"]


def test_offers_a_button_that_skips_an_intro(kodi, watching):
    watch = watching()
    kodi.time = 3.0
    watch.tick()

    assert watch._button is not None
    assert watch._button.is_showing
    watch._button.onClick(1)
    watch.tick()

    assert kodi.player_calls == [("seek", 28)]


def test_does_what_the_sessions_page_asks(kodi, watching):
    watch = watching()

    watch.obey({"kind": "paused"})
    watch.obey({"kind": "stopped", "reason": "Bedtime."})
    watch.obey({"kind": "message", "text": "Hello"})

    assert kodi.player_calls == [("pause",), ("stop",)]
    assert kodi.notifications == ["Bedtime.", "Hello"]
