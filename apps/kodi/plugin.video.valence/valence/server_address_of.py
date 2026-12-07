from __future__ import annotations

import urllib.parse


def server_address_of(typed: str) -> str | None:
    """The address of a server as somebody typed it, tidied.

    It gets `http://` where they left it off, and loses a trailing slash.

    Returns:
        The address, or None where what they typed can't be one.
    """
    address = typed.strip()
    if "://" not in address:
        address = "http://" + address
    address = address.rstrip("/")
    read = urllib.parse.urlsplit(address)
    if read.scheme not in ("http", "https") or not read.netloc:
        return None
    return address
