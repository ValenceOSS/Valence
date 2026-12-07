from __future__ import annotations

from valence.play_track import play_track


def test_plays_the_original_file_signed_in(kodi, valence, signed_in):
    play_track(1, {"id": "t 1"})

    assert kodi.folder.resolved is not None
    succeeded, listed = kodi.folder.resolved
    assert succeeded is True
    assert listed.path.startswith(
        f"{valence.address}/api/music/tracks/t%201/stream?quality=lossless|"
    )
    assert listed.content_lookup is False


def test_fails_before_signing_in(kodi):
    play_track(1, {"id": "t"})

    assert kodi.folder.resolved is not None
    assert kodi.folder.resolved[0] is False
