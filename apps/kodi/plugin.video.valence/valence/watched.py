from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class Watched:
    position_seconds: float
    duration_seconds: float
    is_finished: bool
    updated_at: str
