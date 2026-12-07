from __future__ import annotations

import struct
import zlib

from valence.png_of import png_of


def _pixels(png: bytes) -> tuple[int, list[bytes]]:
    assert png.startswith(b"\x89PNG\r\n\x1a\n")
    width, height, depth, colour = struct.unpack(">IIBB", png[16:26])
    assert (width, depth, colour) == (height, 8, 4)
    start = png.index(b"IDAT") + 4
    length = struct.unpack(">I", png[start - 8 : start - 4])[0]
    raw = zlib.decompress(png[start : start + length])
    stride = 1 + 2 * width
    return width, [raw[row * stride + 1 : (row + 1) * stride] for row in range(height)]


def test_draws_each_square_scaled_inside_a_light_border():
    size, rows = _pixels(png_of([[True, False], [False, True]], 3, 1, 0))

    assert size == (2 + 2) * 3
    assert rows[0][0:2] == b"\xff\xff"
    assert rows[3][2 * 3 : 2 * 3 + 2] == b"\x00\xff"
    assert rows[3][2 * 6 : 2 * 6 + 2] == b"\xff\xff"


def test_clears_the_rounded_corners():
    _, rows = _pixels(png_of([[True]], 10, 1, 10))

    assert rows[0][1] == 0
    assert rows[15][2 * 15 + 1] == 0xFF
