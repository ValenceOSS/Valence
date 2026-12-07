from __future__ import annotations

from valence.read_object import read_object


def test_reads_an_object():
    assert read_object({"album": {"id": "a"}}, "album") == {"id": "a"}


def test_reads_an_empty_object_where_it_is_missing_or_not_an_object():
    assert read_object({"album": ["a"]}, "album") == {}
    assert read_object(None, "album") == {}
