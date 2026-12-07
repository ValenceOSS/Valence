from __future__ import annotations

from valence.reed_solomon_check import reed_solomon_check


def test_adds_the_error_correction_of_a_version_1_m_code():
    data = [32, 91, 11, 120, 209, 114, 220, 77, 67, 64, 236, 17, 236, 17, 236, 17]

    assert reed_solomon_check(data, 10) == [196, 35, 39, 119, 235, 215, 231, 226, 93, 23]
