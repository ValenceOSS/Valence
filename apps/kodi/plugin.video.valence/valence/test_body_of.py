from __future__ import annotations

from valence.answer import Answer
from valence.body_of import body_of


def test_reads_the_body_of_an_answer_that_worked():
    assert body_of(Answer(status=200, body={"a": 1})) == {"a": 1}


def test_says_why_where_it_did_not(kodi):
    assert body_of(Answer(status=0, body=None)) is None
    assert body_of(Answer(status=403, body={"error": "Not for you."})) is None
    assert body_of(Answer(status=500, body=None)) is None

    assert kodi.notifications == [
        "common.valenceCouldNotBeReached",
        "Not for you.",
        "client.playback.playbackProblems.unknownHeading",
    ]


def test_forgets_a_session_the_server_no_longer_knows(kodi, signed_in):
    assert body_of(Answer(status=401, body=None)) is None

    assert not (kodi.data / "account.json").exists()
    assert kodi.notifications == ["kodi.problems.thisKodiWasSignedOut"]
