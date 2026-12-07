from __future__ import annotations

from valence.read_list import read_list


def test_reads_a_list():
    assert read_list({"items": [1, "two"]}, "items") == [1, "two"]


def test_reads_an_empty_list_where_it_is_missing_or_not_a_list():
    assert read_list({"items": {"a": 1}}, "items") == []
    assert read_list({}, "items") == []
    assert read_list("items", "items") == []
