# Contributing to Valence

Thanks for considering a contribution. This document covers process. The coding
rules themselves live in [`CODING_STANDARD.md`](CODING_STANDARD.md) and
are binding — please read them before opening a pull request, because most
review friction comes from rules that are easy to follow and easy to miss.

## Before you start

For anything beyond a small fix, open an issue first. This is not bureaucracy:
several areas of the codebase are more constrained than they look, and it is far
better to learn that a plugin API needs a new extension point before you have
written a workaround than after.

**If you need something the plugin broker does not expose, say so.** Extension
point requests are a first-class issue type with a fast path, deliberately, so
that the brokered plugin model does not become a wall.

## Setup

```bash
pnpm install
docker compose --project-directory . -f docker/compose.dev.yaml up -d db  # Postgres
pnpm ffmpeg:sync         # Valence's own FFmpeg
pnpm dev
```

`pnpm ffmpeg:sync` fetches the build the shipped image carries — the version
pinned in `docker/server.Dockerfile`, so it is the same one — and points your `.env` at
it. It never overwrites `VALENCE_FFMPEG` or `VALENCE_FFPROBE` if you have set them
somewhere deliberate.

Skipping it is not fatal and is worse than it looks. The media service falls
back to whatever `ffmpeg` is on `PATH`, and Homebrew's build has no
`overlay_videotoolbox` and no `tonemap_videotoolbox` — so on a Mac, subtitles
and HDR quietly leave the hardware and nothing says so. A machine with no
`ffmpeg` at all reports every capability as absent, which reads exactly like
hardware that cannot do anything.

Running Valence in the container instead? Nothing to do — the image installs the
same build itself.

Adding a ValenceUI component? Add its alias line to `tsconfig.paths.json` — see
[`CODING_STANDARD.md`](CODING_STANDARD.md) section 3 for why the map is
explicit rather than wildcarded.

Working on the web client only? You can skip the Rust toolchain — use
`pnpm dev --filter=web...`.

Need a library to scan? `pnpm library:fill` writes tiny stand-ins under the
names you give it, one per file: clips for films and episodes, tagged audio for
music and spoken books, and short EPUBs for books. A shell range names a run of
episodes or tracks:

```bash
pnpm library:fill ~/Media/Anime "Some Show (1998)/Season 01/Some Show - S01E"{01..12}.mkv
pnpm library:fill ~/Media/Music "Some Band/Some Album (1999)/0"{1..9}" - Track.flac"
pnpm library:fill ~/Media/Books "An Author/A Book (1965)/A Book.epub"
```

`pnpm library:fill --help` lists its options.

Working on live TV? `pnpm xtream:fake` runs a stand-in Xtream provider on
`http://127.0.0.1:8440`, with username and password `valence`. Each channel
is a live test pattern showing its name and the time. Options set how many
channels and streams it allows, the account's state, and whether it redirects
streams; `pnpm xtream:fake --help` lists them.

Working on the media pipeline? You will need fixtures:

```bash
pnpm fixtures:sync --tier 1
```

Tests requiring an absent tier skip with a message naming the command; they
never silently pass.

Changed a screen the website shows? Its home page is made of screenshots of the
app, so take them again before a release: seven views, each light and dark, in
`apps/landing/public/features` as AVIF at 480, 960, 1600 and 2560 pixels wide,
with a WebP at 960 for older browsers, and the picture at the top in
`apps/landing/public/desktop`.

`pnpm install` reports an unmet peer and it is expected:

```
apps/desktop
└─┬ electron-vite 5.0.0
  └── ✕ unmet peer vite@"^5.0.0 || ^6.0.0 || ^7.0.0": found 8.3.0
```

Nothing is broken. The desktop builds, and the warning is electron-vite
describing a version of Vite it was released before rather than one it refuses
to work with.

It stays until electron-vite ships a stable 6. Only `6.0.0-beta.1` accepts Vite
8, and it has been in beta since April, which is a long time to ask the tool
that builds the desktop binary to spend there. Pinning the desktop back to Vite
7 trades the warning for a worse one: `@vitejs/plugin-react` requires `^8.0.0`
and offers no fallback, so the peer that broke would be one the renderer
actually needs.

## The rules in brief

Full detail in the standards document. The ones that most often surprise people:

- **TypeScript and Rust only.** Config files included.
- **No comments**, other than TSDoc on functions, Rust doc comments, `// SAFETY:`
  on `unsafe` blocks, and lint directives with a reason. If code needs
  explaining, improve the name or the type. If work is outstanding, open an
  issue — not a `TODO`.
- **No `index.ts` barrels**, no `../` imports.
- **No `any`, `unknown`, or `as`.** Untrusted data enters through a Zod schema.
- **No raw `<button>`, `<input>`, `<svg>`** and friends outside `packages/ui`.
  Icons come from Hugeicons' free stroke set, drawn through `@ValenceUI/Icon`.
- **Every behaviour ships with a test**, beside the code it is about. A file with
  no behaviour of its own needs none, and a test that only checks a prop or a
  class reached the page is not wanted.
- **A client feature that needs a newer server checks for it.** Name it in
  `SERVER_FEATURES` and ask with `useServerHas`: the phone, television and
  desktop apps can be newer than the server they're connected to.

Where these map onto lint rules they are enforced by oxlint and husky.
The rest are upheld in review against
[`CODING_STANDARD.md`](CODING_STANDARD.md), which is the reference a
review comment will cite.

**Do not use `--no-verify` to get around a failing hook.** CI runs the same
checks, so it only delays the failure. If a lint rule is wrong, say so in an
issue.

## Commits

[Conventional Commits](https://www.conventionalcommits.org/), enforced at
`commit-msg`:

```
feat(transcoder): preserve HDR10 metadata through transcode
fix(ui): correct MediaCard focus ring in dark theme
docs(server): say how the data layer handles more than one node
```

Types: `feat`, `fix`, `chore`, `docs`, `refactor`, `test`, `perf`, `build`,
`ci`, `style`, `revert`.

Scopes: `web`, `landing`, `server`, `transcoder`, `requests`, `desktop`, `tv`,
`ui`, `contracts`, `core`, `i18n`, `plugin-sdk`, `auth`, `docs`, `deps`, `repo`.
A change spanning several layers takes no scope rather than an invented one.

Changes to the API contract or a plugin extension point **must** be marked
breaking with `!` and a `BREAKING CHANGE:` footer when they are. Both are public
surfaces with support windows.

## Branches

`type/short-description`, with the same types commits carry, lower case and
hyphenated:

```
feat/hide-a-library-per-profile
fix/a-stop-that-ends-one-viewing
docs/say-how-releases-are-cut
```

A branch and the commits on it describe the same piece of work, so they use one
vocabulary rather than two. Names say what the work is, never who is doing it:
`marques/the-thing` tells a reader nothing they can act on.

This is enforced in both directions. `pnpm branch:check` runs on `pre-push`, and
a repository ruleset applies the same rule on GitHub, so `--no-verify` does not
get a badly named branch onto the remote. Bots name their own branches and are
left alone.

## Pull requests

- One logical change per PR.
- Fill in the template, including what you tested and on what hardware — for
  media pipeline work, GPU vendor and driver version matter enormously.
- Update documentation in the same PR. Docs live in the repo precisely so this
  is possible.

## Test media

**Only freely redistributable media may be added as a fixture.** Clips from
commercial films are not redistributable at any length, regardless of intent.
Every fixture records its licence in `fixtures.manifest.json`, and a PR adding
one without a licence field will be rejected. This is a legal constraint on the
project, not a preference.

## Where media comes from

Valence is for media people have the right to use, and the project does not
help anybody find any. In issues, discussions, pull requests and the Discord:

- Do not ask for, offer or discuss where to get media, or which indexers,
  trackers or release groups to use.
- Do not ask for, offer or share access to anybody's server.
- Setting up an indexer, a download client, or Sonarr, Radarr or Lidarr is fine
  to ask about. Which ones to use is not.

The code follows the same rule. Tests, fixtures, examples and documentation use
made-up names for indexers and sites, such as `indexer.example`, and describe a
file by its format ("a 4K HEVC file in Matroska") rather than the title it
holds. Posts that break this are closed or removed.

## Reporting a security issue

Do not open a public issue. See `SECURITY.md`.

Plugin sandbox escapes — anything letting plugin code reach the filesystem,
network, or session data outside its granted capabilities — are treated as
critical. The broker is a security boundary, and we would very much like to hear
about holes in it.
