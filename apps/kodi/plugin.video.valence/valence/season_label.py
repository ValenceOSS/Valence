from __future__ import annotations

from valence.say import say


def season_label(season_number: int | None, name: str | None) -> str:
    """What a season is called: its own name, or else its number, specials or just episodes."""
    if name:
        return name
    if season_number is None:
        return say("common.episodes")
    if season_number == 0:
        return say("common.specials")
    return say("common.seasonSeasonNumber", {"seasonNumber": str(season_number)})
