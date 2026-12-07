from __future__ import annotations

from valence.progress_by_media import progress_by_media
from valence.watched import Watched


def test_reads_where_the_profile_got_to_leaving_out_what_it_dismissed(valence, account):
    valence.answer(
        "GET",
        "/api/progress",
        (
            200,
            {
                "progress": [
                    {
                        "mediaId": "a",
                        "positionSeconds": 60,
                        "durationSeconds": 600,
                        "isFinished": False,
                        "updatedAt": "2026-12-07T10:00:00Z",
                    },
                    {"mediaId": "b", "positionSeconds": 5, "isDismissed": True},
                    {"positionSeconds": 1},
                ]
            },
        ),
    )

    assert progress_by_media(account) == {
        "a": Watched(
            position_seconds=60.0,
            duration_seconds=600.0,
            is_finished=False,
            updated_at="2026-12-07T10:00:00Z",
        )
    }
