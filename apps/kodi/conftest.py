"""Kodi's own modules, faked for the add-on's tests, and a stand-in Valence server to ask."""

from __future__ import annotations

import json
import os
import sys
import threading
import types
import urllib.parse
from dataclasses import dataclass, field
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Callable, Iterator, Union

import pytest

_ADDON_DATA = "special://profile/addon_data/plugin.video.valence/"


class InfoTag:
    """Kodi's video or music details for an entry, remembering each value set on it."""

    def __init__(self) -> None:
        self.values: dict[str, object] = {}

    def __getattr__(self, name: str) -> Callable[..., None]:
        if not name.startswith("set"):
            raise AttributeError(name)

        def keep(*given: object) -> None:
            self.values[name[3:]] = given[0] if len(given) == 1 else given

        return keep


class ListItem:
    """Kodi's entry in a folder, remembering everything set on it."""

    def __init__(
        self, label: str = "", label2: str = "", path: str = "", offscreen: bool = False
    ) -> None:
        self.label = label
        self.label2 = label2
        self.path = path
        self.offscreen = offscreen
        self.art: dict[str, str] = {}
        self.properties: dict[str, str] = {}
        self.context_menu: list[tuple[str, str]] = []
        self.content_lookup: bool | None = None
        self.mime_type = ""
        self.video = InfoTag()
        self.music = InfoTag()

    def getLabel(self) -> str:
        return self.label

    def setArt(self, art: dict[str, str]) -> None:
        self.art.update(art)

    def setProperty(self, key: str, value: str) -> None:
        self.properties[key] = value

    def getProperty(self, key: str) -> str:
        return self.properties.get(key, "")

    def setPath(self, path: str) -> None:
        self.path = path

    def setContentLookup(self, is_looked_up: bool) -> None:
        self.content_lookup = is_looked_up

    def setMimeType(self, mime_type: str) -> None:
        self.mime_type = mime_type

    def addContextMenuItems(self, items: list[tuple[str, str]]) -> None:
        self.context_menu.extend(items)

    def getVideoInfoTag(self) -> InfoTag:
        return self.video

    def getMusicInfoTag(self) -> InfoTag:
        return self.music


@dataclass
class Folder:
    """What the add-on handed Kodi for the folder it asked for."""

    entries: list[tuple[str, ListItem, bool]] = field(default_factory=list)
    sorts: list[int] = field(default_factory=list)
    content: str = ""
    succeeded: bool | None = None
    is_kept: bool | None = None
    resolved: tuple[bool, ListItem] | None = None

    @property
    def labels(self) -> list[str]:
        """The label of each entry, in order."""
        return [listed.label for _, listed, _ in self.entries]


@dataclass
class Kodi:
    """Everything the fakes remember, and what they answer with, for one test."""

    data: Path
    addon: Path
    info_labels: dict[str, str] = field(default_factory=dict)
    conditions: set[str] = field(default_factory=set)
    settings: dict[str, str] = field(default_factory=dict)
    strings: dict[int, str] = field(default_factory=dict)
    builtins: list[str] = field(default_factory=list)
    notifications: list[str] = field(default_factory=list)
    oks: list[tuple[str, str]] = field(default_factory=list)
    asked: list[tuple[object, ...]] = field(default_factory=list)
    inputs: list[str] = field(default_factory=list)
    selects: list[int] = field(default_factory=list)
    yeses: list[bool] = field(default_factory=list)
    windows: dict[int, dict[str, str]] = field(default_factory=dict)
    folder: Folder = field(default_factory=Folder)
    playing_file: str = ""
    is_playing: bool = False
    time: float = 0.0
    total_time: float = 0.0
    player_calls: list[tuple[object, ...]] = field(default_factory=list)
    waits_before_abort: int = 1
    waits: int = 0


KODI: list[Kodi] = []


def _kodi() -> Kodi:
    return KODI[0]


class Dialog:
    def input(
        self, heading: str, defaultt: str = "", type: int = 0, option: int = 0, autoclose: int = 0
    ) -> str:
        _kodi().asked.append(("input", heading, defaultt))
        return _kodi().inputs.pop(0) if _kodi().inputs else ""

    def numeric(
        self, type: int, heading: str, defaultt: str = "", bHiddenInput: bool = False
    ) -> str:
        _kodi().asked.append(("numeric", type, heading, bHiddenInput))
        return _kodi().inputs.pop(0) if _kodi().inputs else defaultt

    def select(self, heading: str, labels: list[str]) -> int:
        _kodi().asked.append(("select", heading, list(labels)))
        return _kodi().selects.pop(0) if _kodi().selects else -1

    def yesno(self, heading: str, message: str) -> bool:
        _kodi().asked.append(("yesno", heading, message))
        return _kodi().yeses.pop(0) if _kodi().yeses else False

    def ok(self, heading: str, message: str) -> bool:
        _kodi().oks.append((heading, message))
        return True

    def notification(self, heading: str, message: str, icon: str = "", time: int = 0) -> None:
        _kodi().notifications.append(message)


class Window:
    def __init__(self, window_id: int) -> None:
        self._properties = _kodi().windows.setdefault(window_id, {})

    def setProperty(self, key: str, value: str) -> None:
        self._properties[key] = value

    def getProperty(self, key: str) -> str:
        return self._properties.get(key, "")

    def clearProperty(self, key: str) -> None:
        self._properties.pop(key, None)


class WindowXMLDialog:
    def __init__(self, *skin: str) -> None:
        self.skin = skin
        self.properties: dict[str, str] = {}
        self.focus = -1
        self.is_showing = False
        self.closes = 0

    def setProperty(self, key: str, value: str) -> None:
        self.properties[key] = value

    def setFocusId(self, control_id: int) -> None:
        self.focus = control_id

    def show(self) -> None:
        self.is_showing = True

    def close(self) -> None:
        self.is_showing = False
        self.closes += 1


class Action:
    def __init__(self, action_id: int) -> None:
        self._id = action_id

    def getId(self) -> int:
        return self._id


class Player:
    def isPlaying(self) -> bool:
        return _kodi().is_playing

    def getTime(self) -> float:
        return _kodi().time

    def getTotalTime(self) -> float:
        return _kodi().total_time

    def getPlayingFile(self) -> str:
        return _kodi().playing_file

    def pause(self) -> None:
        _kodi().player_calls.append(("pause",))

    def stop(self) -> None:
        _kodi().player_calls.append(("stop",))

    def seekTime(self, seconds: float) -> None:
        _kodi().player_calls.append(("seek", seconds))


class Monitor:
    def abortRequested(self) -> bool:
        return _kodi().waits >= _kodi().waits_before_abort

    def waitForAbort(self, seconds: float = 0) -> bool:
        _kodi().waits += 1
        return _kodi().waits >= _kodi().waits_before_abort


class Addon:
    def __init__(self, addon_id: str = "") -> None:
        self._id = addon_id

    def getAddonInfo(self, key: str) -> str:
        return {
            "path": str(_kodi().addon),
            "version": "1.2.3",
            "fanart": str(_kodi().addon / "resources" / "fanart.png"),
        }.get(key, "")

    def getSetting(self, key: str) -> str:
        return _kodi().settings.get(key, "")

    def getLocalizedString(self, number: int) -> str:
        return _kodi().strings.get(number, "")


def _end_of_directory(
    handle: int, succeeded: bool = True, updateListing: bool = False, cacheToDisc: bool = True
) -> None:
    _kodi().folder.succeeded = succeeded
    _kodi().folder.is_kept = cacheToDisc


def _add_directory_items(
    handle: int, items: list[tuple[str, ListItem, bool]], total: int = 0
) -> bool:
    _kodi().folder.entries.extend(items)
    return True


def _set_resolved_url(handle: int, succeeded: bool, listed: ListItem) -> None:
    _kodi().folder.resolved = (succeeded, listed)


def _translate_path(path: str) -> str:
    return path.replace(_ADDON_DATA, str(_kodi().data) + os.sep)


def _module(name: str, **members: object) -> types.ModuleType:
    module = types.ModuleType(name)
    for key, value in members.items():
        setattr(module, key, value)
    sys.modules[name] = module
    return module


_SORTS = {
    name: number
    for number, name in enumerate(
        [
            "SORT_METHOD_UNSORTED",
            "SORT_METHOD_LABEL",
            "SORT_METHOD_LABEL_IGNORE_THE",
            "SORT_METHOD_TITLE",
            "SORT_METHOD_VIDEO_YEAR",
            "SORT_METHOD_DATEADDED",
            "SORT_METHOD_VIDEO_RATING",
            "SORT_METHOD_EPISODE",
            "SORT_METHOD_TRACKNUM",
            "SORT_METHOD_ARTIST_IGNORE_THE",
        ]
    )
}

_module(
    "xbmc",
    Player=Player,
    Monitor=Monitor,
    getInfoLabel=lambda label: _kodi().info_labels.get(label, ""),
    getCondVisibility=lambda condition: condition in _kodi().conditions,
    executebuiltin=lambda command: _kodi().builtins.append(command),  # noqa: PLW0108 - each test has its own Kodi
    log=lambda message, level=0: None,
)
_module(
    "xbmcgui",
    ListItem=ListItem,
    Dialog=Dialog,
    Window=Window,
    WindowXMLDialog=WindowXMLDialog,
    Action=Action,
    ACTION_NAV_BACK=92,
    ACTION_PREVIOUS_MENU=10,
    NOTIFICATION_INFO="info",
    INPUT_ALPHANUM=0,
    ALPHANUM_HIDE_INPUT=2,
)
_module(
    "xbmcplugin",
    endOfDirectory=_end_of_directory,
    addDirectoryItems=_add_directory_items,
    addSortMethod=lambda handle, method: _kodi().folder.sorts.append(method),
    setContent=lambda handle, content: setattr(_kodi().folder, "content", content),
    setResolvedUrl=_set_resolved_url,
    **_SORTS,
)
_module("xbmcaddon", Addon=Addon)
_module(
    "xbmcvfs",
    translatePath=_translate_path,
    exists=os.path.exists,
    mkdirs=lambda path: os.makedirs(path, exist_ok=True),
)


@pytest.fixture(autouse=True)
def kodi(tmp_path: Path) -> Iterator[Kodi]:
    """A fresh Kodi for each test, keeping the add-on's files in the test's own folder."""
    data = tmp_path / "addon_data"
    addon = tmp_path / "addon"
    data.mkdir()
    (addon / "resources").mkdir(parents=True)
    KODI[:] = [Kodi(data=data, addon=addon)]
    yield KODI[0]
    KODI.clear()


Answering = Union[tuple[int, object], Callable[["Asked"], tuple[int, object]]]


@dataclass
class Asked:
    """One request the stand-in server was sent."""

    method: str
    path: str
    query: dict[str, str]
    headers: dict[str, str]
    body: object


@dataclass
class Valence:
    """A stand-in Valence server on this machine, answering each method and path as it's told."""

    address: str
    answers: dict[tuple[str, str], Answering] = field(default_factory=dict)
    asked: list[Asked] = field(default_factory=list)

    def answer(self, method: str, path: str, answering: Answering) -> None:
        """Sets what a method and path answer: a status and body, or a function of the request."""
        self.answers[(method, path)] = answering

    def asked_for(self, method: str, path: str) -> list[Asked]:
        """The requests it was sent for one method and path, in order."""
        return [each for each in self.asked if (each.method, each.path) == (method, path)]


def _handler_for(valence: list[Valence]) -> type[BaseHTTPRequestHandler]:
    class Handler(BaseHTTPRequestHandler):
        def log_message(self, format: str, *given: object) -> None:
            return

        def _answer(self) -> None:
            server = valence[0]
            split = urllib.parse.urlsplit(self.path)
            path = urllib.parse.unquote(split.path)
            length = int(self.headers.get("Content-Length") or 0)
            raw = self.rfile.read(length) if length else b""
            asked = Asked(
                method=self.command,
                path=path,
                query=dict(urllib.parse.parse_qsl(split.query)),
                headers={name.lower(): value for name, value in self.headers.items()},
                body=json.loads(raw) if raw else None,
            )
            server.asked.append(asked)
            answering = server.answers.get((self.command, path), (404, {"error": "none"}))
            status, body = answering(asked) if callable(answering) else answering
            sent = b"" if body is None else json.dumps(body).encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(sent)))
            self.end_headers()
            self.wfile.write(sent)

        do_GET = do_POST = do_PUT = do_DELETE = _answer

    return Handler


@pytest.fixture
def valence() -> Iterator[Valence]:
    """A stand-in Valence server for the test, answering 404 to anything it wasn't told."""
    held: list[Valence] = []
    server = ThreadingHTTPServer(("127.0.0.1", 0), _handler_for(held))
    held.append(Valence(address=f"http://127.0.0.1:{server.server_address[1]}"))
    thread = threading.Thread(target=server.serve_forever, args=(0.01,), daemon=True)
    thread.start()
    yield held[0]
    server.shutdown()
    server.server_close()


@pytest.fixture
def signed_in(kodi: Kodi, valence: Valence) -> dict[str, object]:
    """This Kodi signed in to the stand-in server, as the profile Ada."""
    kept = {"server": valence.address, "token": "a-token", "profileId": "ada", "profileName": "Ada"}
    (kodi.data / "account.json").write_text(json.dumps(kept), encoding="utf-8")
    return kept


@pytest.fixture
def account(signed_in: dict[str, object]) -> object:
    """The account this Kodi is signed in with, as the add-on reads it."""
    from valence.read_account import read_account

    return read_account()
