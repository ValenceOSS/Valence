from __future__ import annotations

import xbmc

from valence.playback_watch import PlaybackWatch
from valence.realtime_link import RealtimeLink

_TICK_SECONDS = 1.0
_LET_GO_SECONDS = 3.0


def run_service() -> None:
    """Runs for as long as Kodi does: on Valence's realtime socket, and watching what plays."""
    monitor = xbmc.Monitor()
    watch = PlaybackWatch()
    link = RealtimeLink(watch.obey)
    link.start()
    while not monitor.abortRequested():
        watch.tick()
        if monitor.waitForAbort(_TICK_SECONDS):
            break
    watch.finish()
    link.stop()
    link.join(_LET_GO_SECONDS)
