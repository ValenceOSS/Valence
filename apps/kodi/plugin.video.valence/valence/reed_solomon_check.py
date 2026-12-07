from __future__ import annotations

_FIELD = 0x11D


def _powers_and_logs() -> tuple[list[int], list[int]]:
    """Each power of 2 in QR codes' Galois field, and the power each number is, for multiplying."""
    powers = [0] * 512
    logs = [0] * 256
    value = 1
    for power in range(255):
        powers[power] = value
        logs[value] = power
        value <<= 1
        if value & 0x100:
            value ^= _FIELD
    for power in range(255, 512):
        powers[power] = powers[power - 255]
    return powers, logs


_POWERS, _LOGS = _powers_and_logs()


def _times(left: int, right: int) -> int:
    """Multiplies two numbers in the field."""
    if left == 0 or right == 0:
        return 0
    return _POWERS[_LOGS[left] + _LOGS[right]]


def _generator(degree: int) -> list[int]:
    """The polynomial whose roots are the first `degree` powers of 2, highest term first."""
    generator = [1]
    for power in range(degree):
        factor = [1, _POWERS[power]]
        product = [0] * (len(generator) + 1)
        for index, coefficient in enumerate(generator):
            for offset, other in enumerate(factor):
                product[index + offset] ^= _times(coefficient, other)
        generator = product
    return generator


def reed_solomon_check(data: list[int], degree: int) -> list[int]:
    """The error-correction codewords a QR code adds after one block of its data.

    Args:
        data: The block's data codewords.
        degree: How many error-correction codewords the block has.

    Returns:
        The error-correction codewords.
    """
    generator = _generator(degree)
    remainder = [*data, *([0] * degree)]
    for index in range(len(data)):
        leading = remainder[index]
        if leading == 0:
            continue
        for offset in range(1, degree + 1):
            remainder[index + offset] ^= _times(generator[offset], leading)
    return remainder[len(data) :]
