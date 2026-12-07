from __future__ import annotations

from valence.user_agent import user_agent


def test_names_kodis_version_then_the_add_ons(kodi):
    kodi.info_labels["System.BuildVersion"] = "21.3 (21.3.0) Git:20250911"

    assert user_agent() == "Kodi/21.3 (plugin.video.valence/1.2.3)"


def test_says_0_where_kodi_does_not_say():
    assert user_agent() == "Kodi/0 (plugin.video.valence/1.2.3)"
