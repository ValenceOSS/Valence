from __future__ import annotations

from valence.data_folder import data_folder


def test_makes_the_folder_where_it_is_not_there_yet(kodi):
    kodi.data.rmdir()

    folder = data_folder()

    assert kodi.data.is_dir()
    assert folder.rstrip("/\\") == str(kodi.data)
