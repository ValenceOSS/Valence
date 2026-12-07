from __future__ import annotations

from valence.read_texts import read_texts


def test_keeps_only_the_text():
    assert read_texts({"genres": ["Drama", 3, None, "Comedy"]}, "genres") == ["Drama", "Comedy"]


def test_reads_nothing_where_it_is_not_a_list():
    assert read_texts({"genres": "Drama"}, "genres") == []
