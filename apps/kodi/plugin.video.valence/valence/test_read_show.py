from __future__ import annotations

from valence.read_show import read_show


def test_reads_a_programme(valence, account):
    valence.answer("GET", "/api/libraries/l/shows/s", (200, {"title": "Ted"}))

    assert read_show(account, "l", "s") == {"title": "Ted"}
