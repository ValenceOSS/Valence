from __future__ import annotations

import json

from valence import realtime_link
from valence.realtime_link import RealtimeLink


class FakeLink:
    def __init__(self, heard: list[str], on_empty) -> None:
        self.heard = heard
        self.on_empty = on_empty
        self.sent: list[dict[str, object]] = []
        self.is_closed = False

    def send_text(self, text: str) -> None:
        self.sent.append(json.loads(text))

    def receive(self, wait_seconds: float) -> str | None:
        if self.heard:
            return self.heard.pop(0)
        self.on_empty()
        return None

    def close(self) -> None:
        self.is_closed = True


def test_identifies_answers_pings_and_passes_on_what_the_sessions_page_asks(
    monkeypatch, valence, signed_in
):
    obeyed: list[dict[str, object]] = []
    link = RealtimeLink(obeyed.append)
    fake = FakeLink(
        [
            json.dumps({"kind": "ping"}),
            json.dumps({"kind": "event", "topic": "presence", "payload": {"kind": "paused"}}),
            json.dumps({"kind": "event", "topic": "library", "payload": {}}),
        ],
        link.stop,
    )
    opened: list[str] = []

    def open_link(address, headers, wait_seconds):
        opened.append(address)
        return fake

    monkeypatch.setattr(realtime_link.WebSocketLink, "open", open_link)

    link.run()

    assert opened == [valence.address.replace("http", "ws", 1) + "/api/realtime"]
    assert fake.sent[0]["kind"] == "identify"
    assert fake.sent[0]["profileId"] == "ada"
    assert {"kind": "pong"} in fake.sent
    assert obeyed == [{"kind": "paused"}]
    assert fake.is_closed


def test_waits_without_connecting_before_signing_in(monkeypatch):
    link = RealtimeLink(lambda asked: None)
    monkeypatch.setattr(realtime_link, "_AGAIN_AFTER_SECONDS", 0.0)
    calls: list[str] = []
    monkeypatch.setattr(realtime_link.WebSocketLink, "open", lambda *given: calls.append("open"))
    monkeypatch.setattr(realtime_link, "read_account", link.stop)

    link.run()

    assert calls == []
