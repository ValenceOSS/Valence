from __future__ import annotations

from valence.account import Account
from valence.read_object import read_object
from valence.read_text import read_text

_STILL_WIDTH = 640
_BACKDROP_WIDTH = 1280
_SIZES = (
    ("poster", ("poster",), 640),
    ("fanart", ("backdrop", "titleBackdrop"), _BACKDROP_WIDTH),
    ("landscape", ("backdrop", "titleBackdrop"), _BACKDROP_WIDTH),
    ("clearlogo", ("logo",), 640),
)


def art_of(account: Account, found: object, *, is_episode: bool = False) -> dict[str, str]:
    """The pictures Kodi shows for a title, from the names Valence serves them under.

    These addresses need no sign-in, so no token is kept in Kodi's picture cache. An episode is
    shown by its own still, over its programme's backdrop.

    Args:
        account: The server the pictures are on.
        found: The title, as Valence lists it.
        is_episode: Whether it is an episode of a programme.

    Returns:
        Kodi's picture kinds, each with its address.
    """
    artwork = read_object(found, "artwork")
    art: dict[str, str] = {}
    for kodi_kind, kinds, width in _SIZES:
        named = next((read_text(artwork, kind) for kind in kinds if read_text(artwork, kind)), None)
        if named:
            art[kodi_kind] = f"{account.server}{named}-w{width}.webp"
    still = read_text(artwork, "backdrop")
    show_backdrop = read_text(artwork, "titleBackdrop")
    if is_episode and still:
        art["thumb"] = f"{account.server}{still}-w{_STILL_WIDTH}.webp"
        if show_backdrop:
            art["fanart"] = f"{account.server}{show_backdrop}-w{_BACKDROP_WIDTH}.webp"
        if "poster" in art:
            art["tvshow.poster"] = art.pop("poster")
    elif "poster" in art:
        art["thumb"] = art["poster"]
    elif "landscape" in art:
        art["thumb"] = art["landscape"]
    return art
