from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class Playing:
    media_id: str
    session_id: str
    is_hls: bool
    duration_seconds: float
