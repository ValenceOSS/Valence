from __future__ import annotations

from valence.kodi_device_profile import kodi_device_profile


def test_plays_files_as_they_are_and_converts_to_hls(kodi):
    profile = kodi_device_profile()

    assert profile["name"] == "Kodi"
    assert {"container": "ts", "videoCodec": "h264", "audioCodec": "aac", "protocol": "hls"} in (
        profile["transcodingProfiles"]
    )
    assert any(each["container"] == "mkv" for each in profile["directPlayProfiles"])
    assert "DolbyVision" not in profile["supportedVideoRanges"]


def test_claims_dolby_vision_only_on_android(kodi):
    kodi.conditions.add("System.Platform.Android")

    assert "DolbyVision" in kodi_device_profile()["supportedVideoRanges"]
