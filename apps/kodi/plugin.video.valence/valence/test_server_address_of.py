from __future__ import annotations

from valence.server_address_of import server_address_of


def test_adds_http_and_drops_a_trailing_slash():
    assert server_address_of(" 192.168.1.20:8420/ ") == "http://192.168.1.20:8420"


def test_keeps_https():
    assert server_address_of("https://watch.example.com") == "https://watch.example.com"


def test_refuses_what_cannot_be_a_server():
    assert server_address_of("   ") is None
    assert server_address_of("ftp://example.com") is None
    assert server_address_of("http://") is None
