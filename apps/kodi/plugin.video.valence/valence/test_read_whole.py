from __future__ import annotations

from valence.read_whole import read_whole


def test_reads_a_whole_number():
    assert read_whole({"year": 2016}, "year") == 2016


def test_reads_nothing_where_it_is_not_a_whole_number():
    assert read_whole({"year": 2016.5}, "year") is None
    assert read_whole({"year": False}, "year") is None
    assert read_whole({}, "year") is None
