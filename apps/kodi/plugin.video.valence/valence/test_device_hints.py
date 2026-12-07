from __future__ import annotations

from valence.device_hints import device_hints


def test_names_kodi_its_system_and_the_machine(kodi):
    kodi.conditions.add("System.Platform.Android")
    kodi.conditions.add("System.Platform.Linux")
    kodi.info_labels["System.FriendlyName"] = "  Living room  "

    hints = device_hints()

    assert hints["app"] == "kodi"
    assert hints["system"] == "androidTv"
    assert hints["form"] == "tv"
    assert hints["name"] == "Living room"
    assert hints["id"]


def test_leaves_out_what_kodi_does_not_say(kodi):
    kodi.conditions.add("System.Platform.OSX")

    hints = device_hints()

    assert hints["system"] == "macos"
    assert "form" not in hints
    assert "name" not in hints
