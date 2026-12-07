from __future__ import annotations

from urllib.parse import urlsplit, urlunsplit


def reachable_address(issued: str, server: str) -> str:
    """Puts the address this Kodi reached Valence on in front of the one the server issued.

    A server builds its addresses from its own base URL, which is often `localhost`, and that is
    no use on a phone across the room. The address Kodi signed in with works on this network, and
    the phone is on the same one. The path and the code are the server's, kept exactly.

    Args:
        issued: The address the server issued.
        server: The address this Kodi uses for Valence.

    Returns:
        The address to show, or the one the server issued where either can't be read.
    """
    try:
        asked = urlsplit(issued)
        here = urlsplit(server)
    except ValueError:
        return issued
    if not asked.scheme or not here.scheme or not here.netloc:
        return issued
    return urlunsplit((here.scheme, here.netloc, asked.path, asked.query, asked.fragment))
