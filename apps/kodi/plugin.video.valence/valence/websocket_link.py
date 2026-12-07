from __future__ import annotations

import base64
import contextlib
import hashlib
import os
import select
import socket
import ssl
import struct
import urllib.parse

from valence.websocket_closed_error import WebSocketClosedError

_ACCEPT_SALT = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"

_TEXT = 0x1
_CONTINUATION = 0x0
_CLOSE = 0x8
_PING = 0x9
_PONG = 0xA

_FINAL = 0x80
_MASKED = 0x80
_LONGEST_HEADERS = 16384
_READ_SECONDS = 15.0


class WebSocketLink:
    def __init__(self, connection: socket.socket, waiting: bytes) -> None:
        """Holds an open WebSocket connection and what has already arrived on it."""
        self._connection = connection
        self._waiting = waiting

    @classmethod
    def open(cls, address: str, headers: dict[str, str], wait_seconds: float) -> WebSocketLink:
        """Opens a WebSocket connection, over TLS where the address is https or wss.

        Args:
            address: The socket's address.
            headers: What else to send when opening it, such as the session.
            wait_seconds: How long to wait for the server.

        Returns:
            The open connection.
        """
        read = urllib.parse.urlsplit(address)
        is_secure = read.scheme in ("https", "wss")
        host = read.hostname or ""
        port = read.port or (443 if is_secure else 80)
        raw = socket.create_connection((host, port), wait_seconds)
        connection = (
            ssl.create_default_context().wrap_socket(raw, server_hostname=host)
            if is_secure
            else raw
        )
        connection.settimeout(_READ_SECONDS)
        key = base64.b64encode(os.urandom(16)).decode("ascii")
        target = (read.path or "/") + (f"?{read.query}" if read.query else "")
        lines = [
            f"GET {target} HTTP/1.1",
            f"Host: {read.netloc}",
            "Upgrade: websocket",
            "Connection: Upgrade",
            f"Sec-WebSocket-Key: {key}",
            "Sec-WebSocket-Version: 13",
            *(f"{name}: {value}" for name, value in headers.items()),
            "",
            "",
        ]
        connection.sendall("\r\n".join(lines).encode("utf-8"))
        answered = b""
        while b"\r\n\r\n" not in answered:
            more = connection.recv(4096)
            if not more or len(answered) > _LONGEST_HEADERS:
                connection.close()
                raise WebSocketClosedError
            answered += more
        head, _, waiting = answered.partition(b"\r\n\r\n")
        expected = base64.b64encode(
            hashlib.sha1((key + _ACCEPT_SALT).encode("ascii")).digest()  # noqa: S324 - the WebSocket handshake is defined with SHA-1
        ).decode("ascii")
        lines_back = head.decode("latin-1").split("\r\n")
        accepted = {
            name.strip().lower(): value.strip()
            for name, _, value in (line.partition(":") for line in lines_back[1:])
        }
        if " 101 " not in lines_back[0] + " " or accepted.get("sec-websocket-accept") != expected:
            connection.close()
            raise WebSocketClosedError
        return cls(connection, waiting)

    def send_text(self, text: str) -> None:
        """Sends a text message."""
        self._send(_TEXT, text.encode("utf-8"))

    def receive(self, wait_seconds: float) -> str | None:
        """Waits for the next text message, answering pings on the way.

        Args:
            wait_seconds: How long to wait for something to arrive.

        Returns:
            The message, or None where nothing whole arrived in time.
        """
        if not self._waiting and not self._has_pending():
            ready, _, _ = select.select([self._connection], [], [], wait_seconds)
            if not ready:
                return None
        parts: list[bytes] = []
        while True:
            first, second = self._take(2)
            opcode = first & 0x0F
            length = second & 0x7F
            if length == 126:
                (length,) = struct.unpack("!H", self._take(2))
            elif length == 127:
                (length,) = struct.unpack("!Q", self._take(8))
            mask = self._take(4) if second & _MASKED else b""
            payload = self._take(length)
            if mask:
                payload = bytes(byte ^ mask[at % 4] for at, byte in enumerate(payload))
            if opcode == _PING:
                self._send(_PONG, payload)
            elif opcode == _CLOSE:
                self.close()
                raise WebSocketClosedError
            elif opcode in (_TEXT, _CONTINUATION):
                parts.append(payload)
                if first & _FINAL:
                    return b"".join(parts).decode("utf-8", errors="replace")
            if not parts and not self._waiting and not self._has_pending():
                return None

    def close(self) -> None:
        """Closes the connection, telling the server where it can still hear."""
        with contextlib.suppress(OSError):
            self._send(_CLOSE, b"")
        self._connection.close()

    def _has_pending(self) -> bool:
        """Whether TLS has already read bytes the socket itself won't report as waiting."""
        return isinstance(self._connection, ssl.SSLSocket) and self._connection.pending() > 0

    def _take(self, count: int) -> bytes:
        """Reads exactly so many bytes, waiting for them where they haven't arrived yet."""
        while len(self._waiting) < count:
            more = self._connection.recv(max(4096, count - len(self._waiting)))
            if not more:
                raise WebSocketClosedError
            self._waiting += more
        taken, self._waiting = self._waiting[:count], self._waiting[count:]
        return taken

    def _send(self, opcode: int, payload: bytes) -> None:
        """Sends one frame, masked as a client's must be."""
        length = len(payload)
        if length < 126:
            header = struct.pack("!BB", _FINAL | opcode, _MASKED | length)
        elif length < 1 << 16:
            header = struct.pack("!BBH", _FINAL | opcode, _MASKED | 126, length)
        else:
            header = struct.pack("!BBQ", _FINAL | opcode, _MASKED | 127, length)
        mask = os.urandom(4)
        masked = bytes(byte ^ mask[at % 4] for at, byte in enumerate(payload))
        self._connection.sendall(header + mask + masked)
