from __future__ import annotations

import xbmc

_CONTAINERS = (
    "mkv",
    "mp4",
    "mov",
    "webm",
    "ts",
    "m2ts",
    "avi",
    "mpeg",
    "mpegps",
    "asf",
    "wmv",
    "flv",
    "ogg",
    "3gp",
)

_VIDEO = (
    "h264",
    "hevc",
    "av1",
    "vp9",
    "vp8",
    "mpeg2video",
    "mpeg2",
    "mpeg4",
    "mpeg1video",
    "vc1",
    "wmv3",
    "msmpeg4v3",
    "h263",
    "theora",
)

_AUDIO = (
    "aac",
    "ac3",
    "eac3",
    "dts",
    "truehd",
    "mlp",
    "flac",
    "alac",
    "mp3",
    "mp2",
    "opus",
    "vorbis",
    "pcm_s16le",
    "pcm_s24le",
    "pcm_s32le",
    "pcm_s16be",
    "pcm_s24be",
    "pcm_f32le",
    "pcm_bluray",
    "pcm_dvd",
    "wmav2",
    "wmapro",
)

_SUBTITLES = ["srt", "webvtt", "ass", "ssa", "vobsub", "pgs", "dvbsub"]


def kodi_device_profile() -> dict[str, object]:
    """What Kodi can play, for Valence to plan playback from.

    Kodi decodes nearly everything itself, so the file is played as it is wherever it can be. Dolby
    Vision is claimed only on Android, the one system where Kodi shows it; elsewhere a Dolby Vision
    file is played by the HDR10 picture underneath it, or converted.

    Returns:
        The device profile, as Valence's contracts describe one.
    """
    ranges = ["SDR", "HDR10", "HDR10Plus", "HLG"]
    if xbmc.getCondVisibility("System.Platform.Android"):
        ranges.append("DolbyVision")
    return {
        "schemaVersion": 1,
        "name": "Kodi",
        "maxWidth": 7680,
        "maxHeight": 4320,
        "maxAudioChannels": 8,
        "supportedVideoRanges": ranges,
        "tenBitVideoCodecs": ["hevc", "av1", "vp9", "h264"],
        "canPlayInterlaced": True,
        "canPlayAnamorphic": True,
        "canRotate": True,
        "surroundAudioCodec": "eac3",
        "supportedSubtitleFormats": _SUBTITLES,
        "directPlayProfiles": [
            {"container": container, "videoCodecs": list(_VIDEO), "audioCodecs": list(_AUDIO)}
            for container in _CONTAINERS
        ],
        "transcodingProfiles": [
            {"container": "ts", "videoCodec": "h264", "audioCodec": "aac", "protocol": "hls"}
        ],
    }
