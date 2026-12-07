from __future__ import annotations

import json

from valence.play import play
from valence.playing_property import PLAYING_PROPERTY


def _answer_the_title(valence):
    valence.answer(
        "GET",
        "/api/media/m",
        (200, {"title": "Alien", "durationSeconds": 7020, "metadata": {"overview": "A crew."}}),
    )


def test_plays_the_file_as_it_is_where_valence_says_kodi_can(kodi, valence, signed_in):
    valence.answer(
        "POST",
        "/api/playback/m/session",
        (200, {"sessionId": "s1", "delivery": {"kind": "direct", "url": "/api/media/m/file"}}),
    )
    _answer_the_title(valence)

    play(1, {"id": "m"})

    assert kodi.folder.resolved is not None
    succeeded, listed = kodi.folder.resolved
    assert succeeded is True
    assert listed.path.startswith(f"{valence.address}/api/media/m/file|")
    assert listed.mime_type == ""
    assert listed.video.values["Plot"] == "A crew."
    asked = valence.asked_for("POST", "/api/playback/m/session")[0].body
    assert asked["deviceProfile"]["name"] == "Kodi"
    assert "requestedQuality" not in asked
    told = json.loads(kodi.windows[10000][PLAYING_PROPERTY])
    assert told == {"mediaId": "m", "sessionId": "s1", "isHls": False, "durationSeconds": 7020}


def test_plays_valences_stream_at_the_quality_chosen(kodi, valence, signed_in):
    kodi.settings["quality"] = "720p"
    valence.answer(
        "POST",
        "/api/playback/m/session",
        (200, {"sessionId": "s1", "delivery": {"kind": "hls", "manifestUrl": "/hls/s1/main.m3u8"}}),
    )
    _answer_the_title(valence)

    play(1, {"id": "m"})

    assert kodi.folder.resolved is not None
    listed = kodi.folder.resolved[1]
    assert listed.path.startswith(f"{valence.address}/hls/s1/main.m3u8|")
    assert listed.mime_type == "application/vnd.apple.mpegurl"
    assert (
        valence.asked_for("POST", "/api/playback/m/session")[0].body["requestedQuality"] == "720p"
    )


def test_fails_where_valence_cannot_play_it(kodi, valence, signed_in):
    valence.answer("POST", "/api/playback/m/session", (422, {"error": "That file is gone."}))

    play(1, {"id": "m"})

    assert kodi.folder.resolved is not None
    assert kodi.folder.resolved[0] is False
    assert kodi.notifications == ["That file is gone."]
