from __future__ import annotations

from valence.account import Account
from valence.show_entry import show_entry

ACCOUNT = Account(server="http://v", token="t", profile_id=None, profile_name=None)


def test_opens_a_programmes_seasons_with_how_much_is_watched():
    entry = show_entry(
        ACCOUNT,
        "lib",
        {"id": "ted", "title": "ted", "year": 2024, "episodeCount": 10, "unwatchedCount": 4},
    )

    assert entry is not None
    assert entry.url == "plugin://plugin.video.valence/?go=seasons&library=lib&show=ted"
    assert entry.listed.properties == {
        "TotalEpisodes": "10",
        "UnWatchedEpisodes": "4",
        "WatchedEpisodes": "6",
    }
    assert "Playcount" not in entry.listed.video.values


def test_counts_a_programme_with_nothing_left_as_watched():
    entry = show_entry(ACCOUNT, "lib", {"id": "ted", "episodeCount": 3, "unwatchedCount": 0})

    assert entry is not None
    assert entry.listed.video.values["Playcount"] == 1


def test_leaves_out_a_programme_with_no_id():
    assert show_entry(ACCOUNT, "lib", {"title": "?"}) is None
