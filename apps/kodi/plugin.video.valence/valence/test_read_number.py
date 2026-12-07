from __future__ import annotations

from valence.read_number import read_number


def test_reads_whole_and_fractional_numbers():
    assert read_number({"rating": 7}, "rating") == 7.0
    assert read_number({"rating": 7.5}, "rating") == 7.5


def test_reads_nothing_where_it_is_not_a_number():
    assert read_number({"rating": True}, "rating") is None
    assert read_number({"rating": "7"}, "rating") is None
    assert read_number([], "rating") is None
