from __future__ import annotations

from valence.answer import Answer
from valence.forget_account import forget_account
from valence.read_text import read_text
from valence.say import say
from valence.tell import tell

_SIGNED_OUT = 401


def body_of(answer: Answer) -> object | None:
    """The body of an answer that worked, telling the person why where it didn't.

    A session the server no longer knows is forgotten, so the add-on asks to sign in again
    rather than failing at every page.

    Returns:
        The body, or None where the request failed.
    """
    if 200 <= answer.status < 300:
        return answer.body
    if answer.status == 0:
        tell(say("common.valenceCouldNotBeReached"))
    elif answer.status == _SIGNED_OUT:
        forget_account()
        tell(say("kodi.problems.thisKodiWasSignedOut"))
    else:
        tell(
            read_text(answer.body, "error")
            or read_text(answer.body, "message")
            or say("client.playback.playbackProblems.unknownHeading")
        )
    return None
