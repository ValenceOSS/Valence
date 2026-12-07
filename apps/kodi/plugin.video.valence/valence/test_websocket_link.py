from __future__ import annotations

import base64
import hashlib
import socket
import struct
import threading

import pytest

from valence.websocket_closed_error import WebSocketClosedError
from valence.websocket_link import WebSocketLink

SALT = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"


def _frame(opcode: int, payload: bytes) -> bytes:
    return struct.pack("!BB", 0x80 | opcode, len(payload)) + payload


def _read_frame(connection: socket.socket) -> tuple[int, bytes]:
    first, second = connection.recv(2)
    length = second & 0x7F
    if length == 126:
        (length,) = struct.unpack("!H", connection.recv(2))
    mask = connection.recv(4)
    payload = b""
    while len(payload) < length:
        payload += connection.recv(length - len(payload))
    return first & 0x0F, bytes(byte ^ mask[at % 4] for at, byte in enumerate(payload))


def _serve(answer_handshake, then):
    listening = socket.create_server(("127.0.0.1", 0))
    heard: dict[str, object] = {}

    def run():
        connection, _ = listening.accept()
        request = b""
        while b"\r\n\r\n" not in request:
            request += connection.recv(4096)
        lines = request.decode("latin-1").split("\r\n")
        headers = {
            n.strip().lower(): v.strip() for n, _, v in (line.partition(":") for line in lines[1:])
        }
        heard["target"] = lines[0]
        heard["headers"] = headers
        connection.sendall(answer_handshake(headers["sec-websocket-key"]))
        then(connection, heard)
        connection.close()
        listening.close()

    thread = threading.Thread(target=run, daemon=True)
    thread.start()
    return f"ws://127.0.0.1:{listening.getsockname()[1]}/api/realtime?x=1", heard, thread


def _accepting(key: str) -> bytes:
    digest = hashlib.sha1((key + SALT).encode("ascii")).digest()  # noqa: S324 - the handshake is SHA-1
    accept = base64.b64encode(digest).decode("ascii")
    return (
        "HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n"
        f"Sec-WebSocket-Accept: {accept}\r\n\r\n"
    ).encode("ascii")


def test_opens_sends_and_hears_text_answering_pings_on_the_way():
    def talk(connection, heard):
        connection.sendall(_frame(0x9, b"hi") + _frame(0x1, "héllo".encode()))
        heard["pong"] = _read_frame(connection)
        heard["sent"] = _read_frame(connection)
        heard["closing"] = _read_frame(connection)

    address, heard, thread = _serve(_accepting, talk)

    link = WebSocketLink.open(address, {"Authorization": "Bearer t"}, 5)
    message = link.receive(5)
    link.send_text("x" * 200)
    link.close()
    thread.join(5)

    assert message == "héllo"
    assert heard["target"] == "GET /api/realtime?x=1 HTTP/1.1"
    assert heard["headers"]["authorization"] == "Bearer t"
    assert heard["pong"] == (0xA, b"hi")
    assert heard["sent"] == (0x1, b"x" * 200)
    assert heard["closing"] == (0x8, b"")


def test_hears_nothing_where_nothing_arrives_in_time():
    done = threading.Event()
    address, _, thread = _serve(_accepting, lambda connection, heard: done.wait(5))

    link = WebSocketLink.open(address, {}, 5)
    assert link.receive(0.05) is None
    done.set()
    link.close()
    thread.join(5)


def test_refuses_a_server_that_does_not_switch_to_websocket():
    address, _, thread = _serve(lambda key: b"HTTP/1.1 401 Unauthorized\r\n\r\n", lambda c, h: None)

    with pytest.raises(WebSocketClosedError):
        WebSocketLink.open(address, {}, 5)
    thread.join(5)


def test_is_closed_when_the_server_closes_it():
    address, _, thread = _serve(
        _accepting, lambda connection, heard: connection.sendall(_frame(0x8, b""))
    )

    link = WebSocketLink.open(address, {}, 5)
    with pytest.raises(WebSocketClosedError):
        link.receive(5)
    thread.join(5)
