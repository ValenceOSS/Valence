from __future__ import annotations

from valence.read_text import read_text


def test_reads_text():
    assert read_text({"title": "Arrival"}, "title") == "Arrival"


def test_reads_nothing_where_it_is_missing_or_not_text():
    assert read_text({"title": 7}, "title") is None
    assert read_text({}, "title") is None
    assert read_text(["title"], "title") is None
