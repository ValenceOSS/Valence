from __future__ import annotations

import hashlib

from valence.qr_code import qr_code

A = [
    "111111100101101111111",
    "100000101011001000001",
    "101110101101001011101",
    "101110101011001011101",
    "101110100100101011101",
    "100000100011001000001",
    "111111101010101111111",
    "000000001100000000000",
    "100000101011011001110",
    "100110000001110111001",
    "001011100110101100000",
    "010101011001111101010",
    "110100111101111111111",
    "000000001100100000101",
    "111111100111010011110",
    "100000100010001000111",
    "101110100111010011100",
    "101110100101111101000",
    "101110100101110111011",
    "100000100011111101000",
    "111111101010100100110",
]


def _rows(text: str) -> list[str]:
    code = qr_code(text)
    assert code is not None
    return ["".join("1" if is_dark else "0" for is_dark in row) for row in code]


def _fingerprint(text: str) -> tuple[int, str]:
    rows = _rows(text)
    return len(rows), hashlib.sha256("\n".join(rows).encode("ascii")).hexdigest()


def test_draws_the_same_code_as_the_qrcode_package():
    assert _rows("a") == A


def test_draws_larger_codes_the_same_as_the_qrcode_package():
    assert _fingerprint("http://192.168.1.20:8420/device?user_code=BXJUGQME") == (
        33,
        "c046b02f7256f585d65bdaf0e275a7acf5215cb0598d623421b212e31b86f4c2",
    )
    assert _fingerprint("x" * 213) == (
        57,
        "f8a692e420006d88c10e55f6fb2f048c68ad07db0d7c3f134adf4ff3fc04aae2",
    )


def test_draws_nothing_past_what_a_code_here_holds():
    assert qr_code("x" * 214) is None
