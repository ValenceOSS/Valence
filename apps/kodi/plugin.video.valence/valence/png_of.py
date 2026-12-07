from __future__ import annotations

import struct
import zlib

_SIGNATURE = b"\x89PNG\r\n\x1a\n"
_GREY_AND_ALPHA = 4
_DARK = 0x00
_LIGHT = 0xFF
_SOLID = 0xFF
_SAMPLES = 4


def _chunk(kind: bytes, data: bytes) -> bytes:
    """One PNG chunk: its length, kind, data and checksum."""
    return (
        struct.pack(">I", len(data))
        + kind
        + data
        + struct.pack(">I", zlib.crc32(kind + data) & 0xFFFFFFFF)
    )


def _coverage(x: int, y: int, size: int, radius: int) -> int:
    """How much of a pixel lies inside a square with rounded corners, as an alpha from 0 to 255."""
    inside = 0
    for row in range(_SAMPLES):
        for column in range(_SAMPLES):
            px = x + (column + 0.5) / _SAMPLES
            py = y + (row + 0.5) / _SAMPLES
            dx = max(radius - px, 0, px - (size - radius))
            dy = max(radius - py, 0, py - (size - radius))
            inside += dx * dx + dy * dy <= radius * radius
    return round(_SOLID * inside / _SAMPLES**2)


def _alphas(y: int, size: int, radius: int) -> bytes:
    """The alpha of each pixel in one row, clear outside the rounded corners."""
    alphas = bytearray([_SOLID]) * size
    if radius <= y < size - radius:
        return bytes(alphas)
    for x in [*range(radius), *range(size - radius, size)]:
        alphas[x] = _coverage(x, y, size, radius)
    return bytes(alphas)


def png_of(dark: list[list[bool]], scale: int, border: int, radius: int) -> bytes:
    """Draws a square grid of dark and light squares, such as a QR code, as a PNG.

    Args:
        dark: The grid, row by row, True where a square is dark.
        scale: How many pixels wide each square is, so Kodi never has to blur it to fit.
        border: How many squares of light to leave around it, a QR code's quiet zone.
        radius: How many pixels to round its corners by, clear beyond them.

    Returns:
        The PNG file's bytes.
    """
    blank = [False] * len(dark[0])
    size = (len(blank) + 2 * border) * scale
    rows: list[bytes] = []
    for line in [blank] * border + dark + [blank] * border:
        greys = b"".join(
            bytes([_DARK if is_dark else _LIGHT]) * scale
            for is_dark in [False] * border + line + [False] * border
        )
        for _ in range(scale):
            pixels = bytearray(2 * size)
            pixels[0::2] = greys
            pixels[1::2] = _alphas(len(rows), size, radius)
            rows.append(b"\x00" + bytes(pixels))
    header = struct.pack(">IIBBBBB", size, size, 8, _GREY_AND_ALPHA, 0, 0, 0)
    return (
        _SIGNATURE
        + _chunk(b"IHDR", header)
        + _chunk(b"IDAT", zlib.compress(b"".join(rows), 9))
        + _chunk(b"IEND", b"")
    )
