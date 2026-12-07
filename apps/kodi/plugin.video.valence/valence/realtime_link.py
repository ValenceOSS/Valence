from __future__ import annotations

import json
import os
import threading
from typing import Callable

from valence.account_file import account_file
from valence.device_hints import device_hints
from valence.read_account import read_account
from valence.read_object import read_object
from valence.read_text import read_text
from valence.this_device_id import this_device_id
from valence.user_agent import user_agent
from valence.websocket_closed_error import WebSocketClosedError
from valence.websocket_link import WebSocketLink

_OPEN_SECONDS = 10.0
_LISTEN_SECONDS = 1.0
_AGAIN_AFTER_SECONDS = 5.0


class RealtimeLink(threading.Thread):
    def __init__(self, obey: Callable[[dict[str, object]], None]) -> None:
        """Keeps this Kodi on Valence's realtime socket.

        That is what shows it among the sessions and lets it hear what they ask of it.

        Args:
            obey: What to do with something the sessions page asks of this Kodi, such as pausing.
        """
        super().__init__(name="valence-realtime", daemon=True)
        self._obey = obey
        self._stopping = threading.Event()

    def stop(self) -> None:
        """Stops listening and closes the socket."""
        self._stopping.set()

    def run(self) -> None:
        """Stays connected while signed in, connecting again after a drop or a new sign-in."""
        while not self._stopping.is_set():
            account = read_account()
            if account is None or account.profile_id is None:
                self._stopping.wait(_AGAIN_AFTER_SECONDS)
                continue
            kept_at = _changed_at()
            address = account.server.replace("http", "ws", 1) + "/api/realtime"
            try:
                link = WebSocketLink.open(
                    address,
                    {"Authorization": f"Bearer {account.token}", "User-Agent": user_agent()},
                    _OPEN_SECONDS,
                )
            except (OSError, WebSocketClosedError):
                self._stopping.wait(_AGAIN_AFTER_SECONDS)
                continue
            try:
                link.send_text(
                    json.dumps(
                        {
                            "kind": "identify",
                            "profileId": account.profile_id,
                            "clientId": this_device_id(),
                            "device": device_hints(),
                        }
                    )
                )
                while not self._stopping.is_set() and _changed_at() == kept_at:
                    message = link.receive(_LISTEN_SECONDS)
                    if message is not None:
                        self._hear(link, message)
            except (OSError, WebSocketClosedError, ValueError):
                pass
            finally:
                link.close()
            if _changed_at() == kept_at:
                self._stopping.wait(_AGAIN_AFTER_SECONDS)

    def _hear(self, link: WebSocketLink, message: str) -> None:
        """Answers the server's pings and passes on what the sessions page asks of this Kodi."""
        read = json.loads(message)
        kind = read_text(read, "kind")
        if kind == "ping":
            link.send_text(json.dumps({"kind": "pong"}))
        elif kind == "event" and read_text(read, "topic") == "presence":
            self._obey(read_object(read, "payload"))


def _changed_at() -> float:
    """When the kept sign-in last changed, so a new sign-in or profile connects afresh."""
    try:
        return os.path.getmtime(account_file())
    except OSError:
        return 0.0
