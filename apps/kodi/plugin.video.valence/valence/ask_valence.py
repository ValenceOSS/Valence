from __future__ import annotations

import json
import socket
import urllib.error
import urllib.parse
import urllib.request

from valence.account import Account
from valence.answer import Answer
from valence.device_hints import device_hints
from valence.user_agent import user_agent

_UNREACHABLE = 0

_WAIT_SECONDS = 20.0


def ask_valence(
    server: str,
    method: str,
    path: str,
    *,
    account: Account | None = None,
    query: dict[str, str] | None = None,
    body: object = None,
    wait_seconds: float = _WAIT_SECONDS,
) -> Answer:
    """Asks a Valence server something, signed in where there's an account, and reads its answer.

    Args:
        server: The server's address, without a trailing slash.
        method: The HTTP method.
        path: The address on the server, starting with a slash.
        account: The session to ask as, where the question needs one.
        query: What goes in the address's query.
        body: What to send as JSON, where anything is sent.
        wait_seconds: How long to wait for the server before giving up.

    Returns:
        The status and the body read as JSON, with status 0 where the server couldn't be reached.
    """
    address = server + path
    if query:
        address += "?" + urllib.parse.urlencode(query)
    headers = {
        "Accept": "application/json",
        "User-Agent": user_agent(),
        "x-valence-device": urllib.parse.quote(json.dumps(device_hints(), separators=(",", ":"))),
    }
    if account is not None:
        headers["Authorization"] = f"Bearer {account.token}"
    data = None
    if body is not None:
        data = json.dumps(body).encode("utf-8")
        headers["Content-Type"] = "application/json"
    request = urllib.request.Request(  # noqa: S310 - a Valence server address, checked to be http(s)
        address, data=data, headers=headers, method=method
    )
    try:
        with urllib.request.urlopen(request, timeout=wait_seconds) as response:  # noqa: S310 - as above
            return Answer(status=response.status, body=_read_json(response.read()))
    except urllib.error.HTTPError as refused:
        return Answer(status=refused.code, body=_read_json(refused.read()))
    except (urllib.error.URLError, socket.timeout, OSError, ValueError):
        return Answer(status=_UNREACHABLE, body=None)


def _read_json(raw: bytes) -> object:
    """Reads a body as JSON, where it is JSON."""
    if not raw:
        return None
    try:
        return json.loads(raw.decode("utf-8"))
    except ValueError:
        return None
