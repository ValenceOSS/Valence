from __future__ import annotations

from valence.reachable_address import reachable_address


def test_puts_the_address_kodi_uses_in_front_of_the_servers_path():
    assert (
        reachable_address("http://localhost:8420/device?user_code=ABCD", "https://tv.example.com")
        == "https://tv.example.com/device?user_code=ABCD"
    )


def test_keeps_what_the_server_issued_where_either_cannot_be_read():
    assert reachable_address("/device", "http://192.168.1.20:8420") == "/device"
    assert reachable_address("http://localhost/device", "nowhere") == "http://localhost/device"
