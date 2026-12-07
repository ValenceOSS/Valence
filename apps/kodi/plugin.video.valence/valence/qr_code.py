from __future__ import annotations

from typing import Callable

from valence.reed_solomon_check import reed_solomon_check

_BLOCKS = {
    1: (10, ((1, 16),)),
    2: (16, ((1, 28),)),
    3: (26, ((1, 44),)),
    4: (18, ((2, 32),)),
    5: (24, ((2, 43),)),
    6: (16, ((4, 27),)),
    7: (18, ((4, 31),)),
    8: (22, ((2, 38), (2, 39))),
    9: (22, ((3, 36), (2, 37))),
    10: (26, ((4, 43), (1, 44))),
}

_ALIGNMENTS = {
    1: (),
    2: (6, 18),
    3: (6, 22),
    4: (6, 26),
    5: (6, 30),
    6: (6, 34),
    7: (6, 22, 38),
    8: (6, 24, 42),
    9: (6, 26, 46),
    10: (6, 28, 50),
}

_BYTE_MODE = 0b0100
_LEVEL_M = 0b00
_PADDING = (0xEC, 0x11)
_FORMAT_GENERATOR = 0x537
_FORMAT_MASK = 0x5412
_VERSION_GENERATOR = 0x1F25

_MASKS: tuple[Callable[[int, int], bool], ...] = (
    lambda x, y: (x + y) % 2 == 0,
    lambda _x, y: y % 2 == 0,
    lambda x, _y: x % 3 == 0,
    lambda x, y: (x + y) % 3 == 0,
    lambda x, y: (x // 3 + y // 2) % 2 == 0,
    lambda x, y: x * y % 2 + x * y % 3 == 0,
    lambda x, y: (x * y % 2 + x * y % 3) % 2 == 0,
    lambda x, y: ((x + y) % 2 + x * y % 3) % 2 == 0,
)

Grid = list[list[bool]]


def _data_codewords(version: int) -> int:
    """How many codewords of data a version holds at level M."""
    return sum(count * size for count, size in _BLOCKS[version][1])


def _count_bits(version: int) -> int:
    """How many bits a version spends on how many bytes follow."""
    return 8 if version < 10 else 16


def _smallest_version(length: int) -> int | None:
    """The smallest version that holds this many bytes, or None when none here does."""
    for version in _BLOCKS:
        if 4 + _count_bits(version) + 8 * length <= 8 * _data_codewords(version):
            return version
    return None


def _codewords(data: bytes, version: int) -> list[int]:
    """The data in byte mode, padded to fill the version, as codewords."""
    bits: list[int] = []

    def append(value: int, width: int) -> None:
        bits.extend((value >> shift) & 1 for shift in range(width - 1, -1, -1))

    append(_BYTE_MODE, 4)
    append(len(data), _count_bits(version))
    for byte in data:
        append(byte, 8)
    capacity = 8 * _data_codewords(version)
    append(0, min(4, capacity - len(bits)))
    append(0, -len(bits) % 8)
    words = [int("".join(map(str, bits[at : at + 8])), 2) for at in range(0, len(bits), 8)]
    padding = 0
    while len(words) < _data_codewords(version):
        words.append(_PADDING[padding % 2])
        padding += 1
    return words


def _interleaved(words: list[int], version: int) -> list[int]:
    """The data split into blocks, each given its error correction, read across the blocks."""
    degree, groups = _BLOCKS[version]
    blocks: list[list[int]] = []
    at = 0
    for count, size in groups:
        for _ in range(count):
            blocks.append(words[at : at + size])
            at += size
    checks = [reed_solomon_check(block, degree) for block in blocks]
    longest = max(len(block) for block in blocks)
    out = [block[index] for index in range(longest) for block in blocks if index < len(block)]
    out.extend(check[index] for index in range(degree) for check in checks)
    return out


def _reserve_information(taken: Grid, version: int) -> None:
    """Keeps the data off the modules the format and version information will take."""
    size = len(taken)
    for index in range(9):
        taken[8][index] = taken[index][8] = True
    for index in range(8):
        taken[8][size - 1 - index] = taken[size - 1 - index][8] = True
    if version >= 7:
        for index in range(18):
            taken[index // 3][size - 11 + index % 3] = True
            taken[size - 11 + index % 3][index // 3] = True


def _function_patterns(version: int) -> tuple[Grid, Grid]:
    """The finders, timing, alignment and dark modules, and every module the data goes around."""
    size = 17 + 4 * version
    dark = [[False] * size for _ in range(size)]
    taken = [[False] * size for _ in range(size)]

    def put(x: int, y: int, is_dark: bool) -> None:
        if 0 <= x < size and 0 <= y < size:
            dark[y][x] = is_dark
            taken[y][x] = True

    def square(x: int, y: int, reach: int, is_light_ring: Callable[[int], bool]) -> None:
        for dy in range(-reach, reach + 1):
            for dx in range(-reach, reach + 1):
                put(x + dx, y + dy, not is_light_ring(max(abs(dx), abs(dy))))

    for index in range(size):
        put(6, index, index % 2 == 0)
        put(index, 6, index % 2 == 0)
    for x, y in ((3, 3), (size - 4, 3), (3, size - 4)):
        square(x, y, 4, lambda ring: ring in (2, 4))
    centres = _ALIGNMENTS[version]
    first, last = (centres[0], centres[-1]) if centres else (0, 0)
    corners = {(first, first), (first, last), (last, first)}
    for x in centres:
        for y in centres:
            if (x, y) not in corners:
                square(x, y, 2, lambda ring: ring == 1)
    _reserve_information(taken, version)
    put(8, size - 8, True)
    return dark, taken


def _place(dark: Grid, taken: Grid, codewords: list[int]) -> None:
    """Lays the codewords' bits up and down the code in pairs of columns, from the right."""
    size = len(dark)
    bits = [(word >> shift) & 1 for word in codewords for shift in range(7, -1, -1)]
    at = 0
    right = size - 1
    while right >= 1:
        if right == 6:
            right = 5
        is_upward = ((size - 1 - right) // 2) % 2 == 0
        for step in range(size):
            y = size - 1 - step if is_upward else step
            for x in (right, right - 1):
                if not taken[y][x]:
                    dark[y][x] = at < len(bits) and bits[at] == 1
                    at += 1
        right -= 2


def _bch(value: int, generator: int, width: int) -> int:
    """The value followed by its BCH remainder, for the format and version information."""
    remainder = value << width
    top = generator.bit_length() - 1
    for shift in range(remainder.bit_length() - 1, top - 1, -1):
        if remainder & (1 << shift):
            remainder ^= generator << (shift - top)
    return (value << width) | remainder


def _with_information(dark: Grid, version: int, mask: int) -> None:
    """Writes the level and mask, twice, and the version where it is 7 or more."""
    size = len(dark)
    bits = _bch((_LEVEL_M << 3) | mask, _FORMAT_GENERATOR, 10) ^ _FORMAT_MASK

    def bit(index: int) -> bool:
        return (bits >> index) & 1 == 1

    for index in range(6):
        dark[index][8] = bit(index)
    dark[7][8] = bit(6)
    dark[8][8] = bit(7)
    dark[8][7] = bit(8)
    for index in range(9, 15):
        dark[8][14 - index] = bit(index)
    for index in range(8):
        dark[8][size - 1 - index] = bit(index)
    for index in range(8, 15):
        dark[size - 15 + index][8] = bit(index)
    dark[size - 8][8] = True
    if version >= 7:
        word = _bch(version, _VERSION_GENERATOR, 12)
        for index in range(18):
            is_dark = (word >> index) & 1 == 1
            dark[index // 3][size - 11 + index % 3] = is_dark
            dark[size - 11 + index % 3][index // 3] = is_dark


def _penalty(dark: Grid) -> int:
    """How hard a masked code is to read, by the four rules that choose its mask."""
    size = len(dark)
    lines = [*dark, *([dark[y][x] for y in range(size)] for x in range(size))]
    score = 0
    finder = (True, False, True, True, True, False, True)
    light = (False,) * 4
    for line in lines:
        run = 1
        for index in range(1, size + 1):
            if index < size and line[index] == line[index - 1]:
                run += 1
                continue
            if run >= 5:
                score += run - 2
            run = 1
        for start in range(size - 6):
            if tuple(line[start : start + 7]) != finder:
                continue
            before = tuple(line[max(start - 4, 0) : start])
            after = tuple(line[start + 7 : start + 11])
            if before == light[: len(before)] or after == light[: len(after)]:
                score += 40
    for y in range(size - 1):
        for x in range(size - 1):
            if dark[y][x] == dark[y][x + 1] == dark[y + 1][x] == dark[y + 1][x + 1]:
                score += 3
    darks = sum(map(sum, dark))
    score += 10 * (abs(darks * 20 - size * size * 10) // (size * size))
    return score


def _masked(dark: Grid, taken: Grid, version: int, mask: int) -> Grid:
    """A copy of the code with a mask applied to its data and the information written."""
    size = len(dark)
    out = [
        [dark[y][x] != (not taken[y][x] and _MASKS[mask](x, y)) for x in range(size)]
        for y in range(size)
    ]
    _with_information(out, version, mask)
    return out


def qr_code(text: str) -> Grid | None:
    """Encodes text as a QR code at error-correction level M, the size a phone reads easily.

    Args:
        text: What the code says, usually an address.

    Returns:
        Its modules, row by row, True where dark and without the quiet zone around it; or None
        when the text is longer than 213 bytes, past what a code here holds.
    """
    data = text.encode("utf-8")
    version = _smallest_version(len(data))
    if version is None:
        return None
    dark, taken = _function_patterns(version)
    _place(dark, taken, _interleaved(_codewords(data, version), version))
    candidates = [_masked(dark, taken, version, mask) for mask in range(8)]
    return min(candidates, key=_penalty)
