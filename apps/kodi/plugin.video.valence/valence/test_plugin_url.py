from __future__ import annotations

import urllib.parse

from valence.plugin_url import plugin_url


def test_addresses_a_page_with_what_it_is_about():
    address = plugin_url("seasons", library="films & more", show="a/b")

    assert address.startswith("plugin://plugin.video.valence/?")
    assert dict(urllib.parse.parse_qsl(address.split("?", 1)[1])) == {
        "go": "seasons",
        "library": "films & more",
        "show": "a/b",
    }
