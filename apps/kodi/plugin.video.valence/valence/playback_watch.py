from __future__ import annotations

import json
import re
import urllib.parse

import xbmc
import xbmcgui

from valence.account import Account
from valence.ask_valence import ask_valence
from valence.playing import Playing
from valence.playing_property import PLAYING_PROPERTY
from valence.read_account import read_account
from valence.read_flag import read_flag
from valence.read_list import read_list
from valence.read_number import read_number
from valence.read_text import read_text
from valence.say import say
from valence.skip_button import SkipButton
from valence.tell import tell
from valence.this_device_id import this_device_id

_HOME_WINDOW = 10000
_REPORT_EVERY_TICKS = 10
_KEEP_ALIVE_EVERY_TICKS = 30
_QUICK_SECONDS = 4.0
_SKIPPABLE = {
    "intro": "client.playback.fetchSegments.skipIntro",
    "recap": "client.playback.fetchSegments.skipRecap",
}
_SKIPPED = {"intro": "common.introSkipped", "recap": "kodi.playback.recapSkipped"}
_DIGITS = re.compile(r"\D")


class PlaybackWatch(xbmc.Player):
    def __init__(self) -> None:
        """Watches what Kodi plays from the add-on.

        It tells Valence where playback got to, keeps the stream alive and offers to skip intros.
        """
        super().__init__()
        self._playing: Playing | None = None
        self._account: Account | None = None
        self._position = 0.0
        self._duration = 0.0
        self._is_paused = False
        self._ticks = 0
        self._segments: list[tuple[str, float, float]] = []
        self._skips_intros = False
        self._handled: set[int] = set()
        self._button: SkipButton | None = None
        self._button_for = -1

    def onAVStarted(self) -> None:  # noqa: N802 - Kodi names this callback
        """Starts watching, where what began is what the add-on asked Valence for."""
        home = xbmcgui.Window(_HOME_WINDOW)
        told = home.getProperty(PLAYING_PROPERTY)
        home.clearProperty(PLAYING_PROPERTY)
        self._finish(has_ended=False)
        account = read_account()
        if not told or account is None or not self.getPlayingFile().startswith(account.server):
            return
        read = json.loads(told)
        media_id = read_text(read, "mediaId")
        session_id = read_text(read, "sessionId")
        if media_id is None or session_id is None:
            return
        self._account = account
        self._playing = Playing(
            media_id=media_id,
            session_id=session_id,
            is_hls=read_flag(read, "isHls"),
            duration_seconds=read_number(read, "durationSeconds") or 0.0,
        )
        self._position = 0.0
        self._duration = self._playing.duration_seconds
        self._is_paused = False
        self._ticks = 0
        self._handled = set()
        self._segments = self._read_segments(account, media_id)
        self._skips_intros = self._reads_skips_intros(account)
        self._say_where()

    def onPlayBackPaused(self) -> None:  # noqa: N802 - Kodi names this callback
        """Tells Valence straight away that it paused."""
        self._is_paused = True
        self._say_where()

    def onPlayBackResumed(self) -> None:  # noqa: N802 - Kodi names this callback
        """Tells Valence straight away that it carried on."""
        self._is_paused = False
        self._say_where()

    def onPlayBackStopped(self) -> None:  # noqa: N802 - Kodi names this callback
        """Saves where it stopped and ends the session."""
        self._finish(has_ended=False)

    def onPlayBackEnded(self) -> None:  # noqa: N802 - Kodi names this callback
        """Saves that it was watched to the end and ends the session."""
        self._finish(has_ended=True)

    def onPlayBackError(self) -> None:  # noqa: N802 - Kodi names this callback
        """Saves where it got to and ends the session."""
        self._finish(has_ended=False)

    def tick(self) -> None:
        """Reads where playback is, once a second, and passes it on as each report falls due."""
        if self._playing is None or self._account is None:
            return
        try:
            self._position = self.getTime()
            total = self.getTotalTime()
        except RuntimeError:
            return
        if total > 0:
            self._duration = total
        self._ticks += 1
        self._say_where()
        if self._ticks % _REPORT_EVERY_TICKS == 0:
            self._report()
        if self._playing.is_hls and self._ticks % _KEEP_ALIVE_EVERY_TICKS == 0:
            ask_valence(
                self._account.server,
                "POST",
                f"/api/playback/session/{urllib.parse.quote(self._playing.session_id)}/heartbeat",
                account=self._account,
                query={"clientId": this_device_id()},
                body={"isPlaying": not self._is_paused},
                wait_seconds=_QUICK_SECONDS,
            )
        self._mind_skippable()

    def obey(self, asked: dict[str, object]) -> None:
        """Does what the sessions page asked of this Kodi: pause, carry on, stop, or show a message.

        Args:
            asked: What was asked, as Valence's realtime socket sends it.
        """
        kind = read_text(asked, "kind")
        player = xbmc.Player()
        reason = read_text(asked, "reason") or read_text(asked, "text")
        is_playing = player.isPlaying()
        if kind in ("paused", "resumed"):
            if is_playing and self._is_paused == (kind == "resumed"):
                player.pause()
        elif kind == "stopped":
            if is_playing:
                player.stop()
        elif kind != "message":
            return
        if reason:
            tell(reason)

    def finish(self) -> None:
        """Saves where it got to and ends the session, as Kodi closes."""
        self._finish(has_ended=False)

    def _say_where(self) -> None:
        """Tells Valence's sessions page whether it's playing and where it is."""
        if self._playing is None or self._account is None:
            return
        ask_valence(
            self._account.server,
            "POST",
            f"/api/presence/{urllib.parse.quote(this_device_id())}/heartbeat",
            account=self._account,
            body={
                "isPlaying": not self._is_paused,
                "health": {
                    "positionSeconds": max(self._position, 0.0),
                    "durationSeconds": max(self._duration, 0.0),
                    "bufferedAheadSeconds": _buffered_ahead(self._position, self._duration),
                    "presentedWidth": _pixels("Player.Process(videowidth)"),
                    "presentedHeight": _pixels("Player.Process(videoheight)"),
                },
            },
            wait_seconds=_QUICK_SECONDS,
        )

    def _report(self) -> None:
        """Saves where the profile got to, so every Valence app carries on from there."""
        if self._playing is None or self._account is None or self._position <= 0:
            return
        ask_valence(
            self._account.server,
            "PUT",
            f"/api/media/{urllib.parse.quote(self._playing.media_id)}/progress",
            account=self._account,
            body={"positionSeconds": self._position, "durationSeconds": max(self._duration, 1.0)},
            wait_seconds=_QUICK_SECONDS,
        )

    def _finish(self, *, has_ended: bool) -> None:
        """Saves where it stopped, ends the session and freshens the page behind the player."""
        if self._playing is None or self._account is None:
            return
        if has_ended and self._duration > 0:
            self._position = self._duration
        self._report()
        device = urllib.parse.quote(this_device_id())
        ask_valence(
            self._account.server,
            "DELETE",
            f"/api/playback/session/{urllib.parse.quote(self._playing.session_id)}",
            account=self._account,
            query={"clientId": this_device_id()},
            wait_seconds=_QUICK_SECONDS,
        )
        ask_valence(
            self._account.server,
            "DELETE",
            f"/api/presence/{device}/watching",
            account=self._account,
            wait_seconds=_QUICK_SECONDS,
        )
        self._close_button()
        self._playing = None
        if xbmc.getInfoLabel("Container.FolderPath").startswith("plugin://plugin.video.valence/"):
            xbmc.executebuiltin("Container.Refresh")

    def _mind_skippable(self) -> None:
        """Skips an intro or a recap as playback enters it, or offers a button to.

        Which one follows the profile's own choice, and it happens each time playback enters it.
        """
        if self._button is not None and self._button.is_pressed:
            self.seekTime(self._segments[self._button_for][2])
            self._button = None
        for at, (kind, start, end) in enumerate(self._segments):
            if kind not in _SKIPPABLE:
                continue
            is_inside = start <= self._position < end - 1
            if not is_inside:
                self._handled.discard(at)
                if at == self._button_for:
                    self._close_button()
                continue
            if at in self._handled:
                continue
            self._handled.add(at)
            if self._skips_intros:
                self.seekTime(end)
                tell(say(_SKIPPED[kind]))
                continue
            self._close_button()
            self._button = SkipButton.saying(say(_SKIPPABLE[kind]))
            self._button_for = at
            self._button.show()

    def _close_button(self) -> None:
        """Takes the skip button away, where it's showing."""
        if self._button is not None:
            self._button.close()
        self._button = None
        self._button_for = -1

    @staticmethod
    def _read_segments(account: Account, media_id: str) -> list[tuple[str, float, float]]:
        """The intros, recaps and credits Valence found in a title."""
        answer = ask_valence(
            account.server,
            "GET",
            f"/api/media/{urllib.parse.quote(media_id)}/segments",
            account=account,
            wait_seconds=_QUICK_SECONDS,
        )
        found: list[tuple[str, float, float]] = []
        for segment in read_list(answer.body, "segments"):
            kind = read_text(segment, "kind")
            start = read_number(segment, "startSeconds")
            end = read_number(segment, "endSeconds")
            if kind and start is not None and end is not None and end > start:
                found.append((kind, start, end))
        return found

    @staticmethod
    def _reads_skips_intros(account: Account) -> bool:
        """Whether the profile watching has Valence skip intros without asking."""
        answer = ask_valence(
            account.server, "GET", "/api/profiles", account=account, wait_seconds=_QUICK_SECONDS
        )
        for profile in read_list(answer.body, "profiles"):
            if read_text(profile, "id") == account.profile_id:
                return read_flag(profile, "skipsIntros")
        return False


def _buffered_ahead(position: float, duration: float) -> float:
    """How many seconds past where it's playing Kodi has already loaded."""
    try:
        loaded = float(xbmc.getInfoLabel("Player.ProgressCache") or 0) / 100 * duration
    except ValueError:
        return 0.0
    return round(max(loaded - position, 0.0), 1)


def _pixels(label: str) -> int:
    """Reads a size Kodi shows as words, such as `1,920`, as a number."""
    digits = _DIGITS.sub("", xbmc.getInfoLabel(label))
    return int(digits) if digits else 0
