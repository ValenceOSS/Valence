# Brand marks

The marks of the browsers, systems and televisions a session can be watched on, so the admin can
say at a glance what a session is running in, of the download clients Valence sends releases to,
and of the places the project lives, for the sites' footer. Each but Windows and Valence is one
file from [Simple Icons](https://simpleicons.org) 16.33.0, which releases them under
[CC0 1.0](https://github.com/simple-icons/simple-icons/blob/develop/LICENSE.md). They are kept as
files and drawn through a CSS mask by `BrandGlyph`, so no SVG is ever inlined.

| File                 | Mark          |
| -------------------- | ------------- |
| `android.svg`        | Android       |
| `apple.svg`          | Apple         |
| `brave.svg`          | Brave         |
| `discord.svg`        | Discord       |
| `docker.svg`         | Docker        |
| `emby.svg`           | Emby          |
| `firefoxbrowser.svg` | Firefox       |
| `github.svg`         | GitHub        |
| `googlechrome.svg`   | Google Chrome |
| `hitachi.svg`        | Hitachi       |
| `jellyfin.svg`       | Jellyfin      |
| `lg.svg`             | LG            |
| `linux.svg`          | Linux         |
| `opera.svg`          | Opera         |
| `plex.svg`           | Plex          |
| `qbittorrent.svg`    | qBittorrent   |
| `safari.svg`         | Safari        |
| `samsung.svg`        | Samsung       |
| `silo.svg`           | Silo          |
| `toshiba.svg`        | Toshiba       |
| `transmission.svg`   | Transmission  |
| `valence.svg`        | Valence       |
| `vivaldi.svg`        | Vivaldi       |
| `windows.svg`        | Windows       |

Simple Icons no longer carries Microsoft's marks, at Microsoft's request, so `windows.svg` is the
filled `brand-windows` from [Tabler Icons](https://tabler.io/icons) 3.46.0, released under the
[MIT licence](https://github.com/tabler/tabler-icons/blob/main/LICENSE), the mark the landing page
already shows for its Windows download. Edge, ChromeOS, an Xbox, and Hisense, Philips, JVC and
Sharp televisions, and the SABnzbd and NZBGet download clients, keep a generic shape: Simple Icons
has no marks for them, and its `sharp` is an image library, not the television maker. A browser
that says only that it is built on Chromium is shown with Chrome's mark: its user agent cannot be
told apart from Chrome's, and Chrome is the one it almost always is.

`qbittorrent.svg` has had its inner circle taken out and is filled even-odd, so it is the solid
disc of qBittorrent's own app icon with the letters cut through it. Simple Icons carries its
outline tray icon, which looked half the weight of Transmission's solid mark beside it.

`valence.svg` is Valence's own logo, copied from `assets/valence-logo.svg` by `pnpm brand:render`;
change it there, not here.

`jellyfin.svg` and `emby.svg` come from Simple Icons 16.41.0, for the home page's comparison with
those servers. Simple Icons carries only Plex's wordmark, so `plex.svg` is the chevron cut from it,
scaled to fill the square. `silo.svg` is `silo-mark-mono.svg` from Silo's own
[brand assets](https://siloserver.org/brand), with its fixed size and colour taken off.
