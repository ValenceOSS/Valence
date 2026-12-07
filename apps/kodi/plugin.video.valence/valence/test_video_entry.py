from __future__ import annotations

from valence.account import Account
from valence.video_entry import video_entry
from valence.watched import Watched

ACCOUNT = Account(server="http://v", token="t", profile_id=None, profile_name=None)


def test_plays_a_film_and_offers_to_mark_it_watched():
    entry = video_entry(ACCOUNT, {"id": "alien", "title": "Alien", "durationSeconds": 7020.4}, {})

    assert entry is not None
    assert entry.url == "plugin://plugin.video.valence/?go=play&id=alien"
    assert entry.is_folder is False
    assert entry.listed.properties["IsPlayable"] == "true"
    assert entry.listed.video.values["MediaType"] == "movie"
    [(label, action)] = entry.listed.context_menu
    assert label == "common.markAsWatched"
    assert action == "RunPlugin(plugin://plugin.video.valence/?go=watched&id=alien&duration=7020)"


def test_offers_to_mark_a_finished_episode_unwatched():
    place = Watched(position_seconds=1, duration_seconds=1, is_finished=True, updated_at="")

    entry = video_entry(ACCOUNT, {"id": "e1", "title": "Pilot", "seriesId": "ted"}, {"e1": place})

    assert entry is not None
    assert entry.listed.video.values["MediaType"] == "episode"
    assert entry.listed.context_menu[0][0] == "common.markAsUnwatched"


def test_leaves_out_a_title_with_no_id():
    assert video_entry(ACCOUNT, {"title": "?"}, {}) is None
