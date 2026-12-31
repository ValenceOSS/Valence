# Valence

A self-hosted streaming platform with first-class plugin, theme, API and
documentation support, plus integrated media requesting.

## Read before writing any code

- [`CODING_STANDARD.md`](CODING_STANDARD.md) — binding coding rules

The standards document is authoritative. What follows is a summary for quick
reference, not a substitute for reading it.

## Non-negotiables

1. **TypeScript and Rust only.** No JavaScript files, including config. The
   phone and TV clients are React Native under Expo, TypeScript like the rest.
   The carve-outs are Swift inside an Apple-platform client's native modules,
   `apps/<client>/modules/<module>/ios/`, and Kotlin inside an Android client's,
   `apps/<client>/modules/<module>/android/`, each wrapping a system control or
   capability for TypeScript to use, and Python in `apps/kodi/`, because Kodi
   only runs add-ons written in it — see the standard for their limits.
2. **No duplication across modules.** Needed twice means extracted and shared.
3. **No `./` or `../` imports.** Use `@ValenceUI/*`, `@ValenceClient/*`, `@ValenceContracts/*`,
   `@ValenceCore/*`, `@ValenceSDK/*`, `@ValenceDatabase/*`, `@ValenceI18n/*`,
   `@ValenceNative/*`, `@ValenceLabs/core/*`, `@ValenceLabs/graphs/*`,
   `@ValenceLabs/screens/*`, `@ValenceLabsSite/*` and the rest of `tsconfig.paths.json`, for a
   file in the same folder too. The exceptions are `#dialect/*` inside `apps/server`,
   `apps/requests` and `packages/database`, a package subpath import resolved by
   build condition to the package's postgres folder, or its mysql folder under
   the `mysql` condition; `#sandbox/*` for the plugin sandbox, which Node runs as written; and
   `@import`, `@source` and `url()` inside a `.css` file.
4. **No `index.ts` / `index.tsx`.** No barrel files, ever.
5. **`export { ComponentName }`** — named exports only, no default exports and
   no module objects. One member per file, filename matches the member. Set
   `displayName` on every component.
6. **No comments.** TSDoc on functions only — one sentence saying what it does,
   plus `@param`/`@returns` where the name and type do not already say it. Never
   on a type, a constant or a property. Rust `///` and `// SAFETY:` on `unsafe`
   blocks. Lint directives with a reason. Nothing else — no `TODO`, no
   commented-out code, no section banners.
7. **No `any`, no `unknown`, no `as` assertions.** `as const` and `satisfies`
   are fine. Untrusted input enters through a Zod schema.
8. **One ValenceUI component owns each interactive element.** `<button>` lives in
   `Button`, text inputs in `TextField`, `<input type="file">` in `FilePicker`,
   `<dialog>` in `Dialog`, `<iframe>` in `EmbeddedVideo`, `<a>` in `Link` — and
   nowhere else,
   including elsewhere in ValenceUI.
   Every other control composes one of those; there is no `IconButton`. oxlint
   enforces it.
9. **No raw SVG anywhere.** Icons come from `@keyline-icons/react` and are
   drawn by `@ValenceUI/Icon`, never by the renderer directly. Brand marks and
   the landing site's hand-drawn doodles are files, drawn only by `BrandGlyph`
   and `Doodle` through a CSS mask.
   The only inline SVG is in `StatusMark` and `StatusRing` (the spinner's mark, drawn
   through `Spinner`).
10. **Every behaviour has a test, not every file.** Test flows, decisions,
    errors, permissions, contracts, calculations and fixed bugs; never that a
    prop, class or fixed text reaches the page, nor what another test already
    proves. Vitest, co-located — except `apps/mobile`, `apps/tv` and
    `packages/native`, which use `jest-expo` for what React Native needs.
11. **Conventional Commits.**
12. **No hard-coded words.** Everything a person reads is a key in
    `packages/i18n/src/locales/en.json`, with a note in `notes.json`, translated
    with i18next's `t`; run `pnpm i18n:write` after editing them. Servers send
    `{ code, message, values }` (`toMessage`) and refuse with
    `{ error, code, values }` (`refuse`); logs and webhooks stay English.
    oxlint's `valence/no-hard-coded-strings` enforces it.

## File layout

```
components/MediaCard/
  MediaCard.tsx
  MediaCard.types.ts
  MediaCard.test.tsx
  animations/fadeIn.tsx
  components/MediaCardBadge/
    MediaCardBadge.tsx
    MediaCardBadge.test.tsx
```

PascalCase for components and their type/test files. camelCase for hooks and
standalone functions. snake_case for Rust modules.

## Stack

| Layer         | Choice                                              |
| ------------- | --------------------------------------------------- |
| API contract  | Hono + `@hono/zod-openapi`                          |
| API reference | Scalar, on the documentation site (`apps/docs`)     |
| Auth          | better-auth                                         |
| Data          | Postgres, MySQL or MariaDB + Drizzle; jobs in-house |
| Plugins       | Process-per-plugin, brokered                        |
| Media         | Rust + FFmpeg child process                         |
| UI            | Radix + Tailwind + CVA + Motion                     |
| Desktop       | Electron, a window onto the server                  |
| Phone         | Expo + React Native, no admin                       |
| Lint          | oxlint (type-aware) + oxfmt + husky                 |
| Realtime      | One WebSocket, viewer + admin feeds                 |
| Web state     | TanStack Query + TanStack Router                    |

**Not used:** the shadcn registry (its conventions are adopted, its generated code
is not), Redis, SQLite, MongoDB, pg-boss, tRPC as a primary API, barrel files.

## Where front-end code goes

The application is `packages/client` and `packages/screens`; a client is a host
that runs it.

| Directory          | What it holds                                                     |
| ------------------ | ----------------------------------------------------------------- |
| `packages/client`  | What Valence is: readers, queries, realtime, session, sharing     |
| `packages/screens` | What Valence looks like: every screen, and the routes onto them   |
| `apps/web`         | What a browser is: entry, platform, socket, service worker        |
| `apps/mobile`      | What a phone is: entry, platform, and the screens it draws        |
| `apps/tv`          | What a television is: entry, platform, and the screens it draws   |
| `packages/native`  | What the phone and the television share that touches React Native |

- **Neither package may import `@ValenceWeb/*`.** oxlint says so. Neither reaches
  into a client. `packages/client` may not import `@ValenceUI/*` either — it does
  not draw — while `packages/screens` is what draws.
- **Anything either needs from a client is a port on `Platform`** — today a
  device store, what to call this client, which client this is, and opening a
  socket. A host installs them with `installPlatform` before anything else runs.
- **What the phone and the television both need goes in `packages/native`** when
  it touches React Native (an alert, a native hook), and in `packages/client`
  when it does not. It holds behaviour, never screens: touch and a remote draw
  differently. It cannot import either app or anything that draws the web.
- **A host is eight source files.** If something you are adding to `apps/web`
  is not the entry point, a platform port or a browser API, it belongs in a
  package.

## Working expectations

- **Adding a ValenceUI component?** Add its alias line to `tsconfig.paths.json`.
  Component aliases are listed explicitly, one per component — TS path mapping
  cannot expand `@ValenceUI/*` to `components/*/*.tsx`.
- **Missing a ValenceUI component?** Add it to ValenceUI. Do not work around it locally
  with a raw element.
- **A rule appears to conflict with a library's expectations?** Raise it rather
  than silently deviating. Rules are amendable; silent exceptions are not.
- **Never lower a coverage threshold or disable a lint rule to make a build
  pass.** Both are their own PR with their own justification.
