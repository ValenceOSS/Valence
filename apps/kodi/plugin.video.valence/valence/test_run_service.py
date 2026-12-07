from __future__ import annotations

from valence import run_service as service
from valence.run_service import run_service


class FakeWatch:
    def __init__(self) -> None:
        self.ticks = 0
        self.finished = False

    def tick(self) -> None:
        self.ticks += 1

    def finish(self) -> None:
        self.finished = True

    def obey(self, asked: dict[str, object]) -> None:
        return


class FakeLink:
    def __init__(self, obey) -> None:
        self.calls: list[str] = []

    def start(self) -> None:
        self.calls.append("start")

    def stop(self) -> None:
        self.calls.append("stop")

    def join(self, seconds: float) -> None:
        self.calls.append("join")


def test_watches_until_kodi_closes_then_lets_go(kodi, monkeypatch):
    kodi.waits_before_abort = 3
    made: dict[str, object] = {}
    monkeypatch.setattr(service, "PlaybackWatch", lambda: made.setdefault("watch", FakeWatch()))
    monkeypatch.setattr(
        service, "RealtimeLink", lambda obey: made.setdefault("link", FakeLink(obey))
    )

    run_service()

    watch = made["watch"]
    link = made["link"]
    assert isinstance(watch, FakeWatch)
    assert isinstance(link, FakeLink)
    assert (watch.ticks, watch.finished) == (3, True)
    assert link.calls == ["start", "stop", "join"]
