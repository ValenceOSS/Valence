from __future__ import annotations

from valence.this_device_id import this_device_id


def test_makes_one_name_and_keeps_it(kodi):
    made = this_device_id()

    assert this_device_id() == made
    assert (kodi.data / "device-id").read_text(encoding="utf-8") == made


def test_makes_a_new_one_where_the_kept_one_is_not_a_name(kodi):
    (kodi.data / "device-id").write_text("../../etc", encoding="utf-8")

    assert this_device_id() != "../../etc"
