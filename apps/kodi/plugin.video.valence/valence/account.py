from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class Account:
    server: str
    token: str
    profile_id: str | None
    profile_name: str | None
