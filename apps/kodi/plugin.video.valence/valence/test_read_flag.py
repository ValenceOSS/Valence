from __future__ import annotations

from valence.read_flag import read_flag


def test_reads_true_only_where_it_is_true():
    assert read_flag({"hasPin": True}, "hasPin") is True
    assert read_flag({"hasPin": "yes"}, "hasPin") is False
    assert read_flag({"hasPin": 1}, "hasPin") is False
    assert read_flag(None, "hasPin") is False
