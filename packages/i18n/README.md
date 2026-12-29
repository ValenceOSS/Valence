# Valence strings

Every word Valence shows a person, and the helpers that translate them, built on
[i18next](https://www.i18next.com). Nothing a person reads is written inline in the code. Each
string is a key in `src/locales/en.json`, and the code refers to it by that key.

## The locale files

`src/locales/en.json` maps each key to its English, sorted by key:

```json
{
  "error.requests.noSuchBlockedRelease": "No such blocked release.",
  "requests.downloads.clientSaid": "{name} said: {said}"
}
```

`src/locales/notes.json` has the same keys, each with a note for the translator: where the text
appears and what fills each gap.

- **The key** is the code a client translates by. It is dotted and camelCase, and its first
  segment is where the string is used: `error`, `common`, `server`, `requests`, `core`,
  `contracts`. Once released, a key is permanent, because servers store it and clients look it up.
- **The text** is the English. A `{name}` in it is a gap, filled when it is translated.

No two keys share a text. If the same words are needed twice, the second place uses the first key.

A string that changes with a number has two keys, `<key>.one` and `<key>.other`, i18next's plural
forms. Both fill `{count}`, and they are the only keys allowed to repeat a text. Languages with more
forms add `.few`, `.many`, `.two` or `.zero` in their own file.

Every other language has a file of its own, `src/locales/<language>.json`, with the same keys in the
same order. Each one holds the English until it is translated. `LANGUAGES.ts` lists the languages,
and a test checks that every file keeps the same keys and fills the same gaps as the English.

### Adding or changing a string

1. Add the key to `en.json` and its note to `notes.json`. Order doesn't matter.
2. Run `pnpm i18n:write`. It sorts both files, adds new keys to every other language in English and
   removes deleted ones.
3. Refer to the string by its key. The keys are typed from `en.json`, so a mistyped key is a type
   error.

Changing the English of an existing key doesn't change its translations. They become stale, and a
translator has to catch that. If the meaning changes, give the string a new key.

## Translating

| Helper                          | Returns                 | For                                                            |
| ------------------------------- | ----------------------- | -------------------------------------------------------------- |
| `t(key, options?)`              | `string`                | Words in the current language; `{ count }` picks the form      |
| `tParts(key, fillings, count?)` | `(string \| Filling)[]` | A sentence whose gap holds an element, such as a link          |
| `formatList(names)`             | `string`                | Names as one list, the language's way                          |
| `toMessage(key, values?)`       | `Message`               | Something a server tells a person, to store or to send         |
| `toListMessage(items)`          | `Message`               | Several names or messages, as "a, b and c"                     |
| `toReasonsMessage(messages)`    | `Message`               | Several separate reasons, run together                         |
| `verbatimMessage(text)`         | `Message`               | Text from elsewhere (a download client, a plugin), not our own |
| `translateMessage(message)`     | `string`                | A client showing a `Message` in its own language               |
| `translateMessageIfAny(m)`      | `string \| null`        | The same, for something that may be absent                     |
| `refuse(key, values?)`          | `RefusalBody`           | The body of an error response                                  |
| `refuseWith(message)`           | `RefusalBody`           | An error response for a reason already held as a `Message`     |

`t` is i18next's `t` for one shared instance, `i18n`, set up with Valence's options: flat keys,
`{gap}` interpolation and no HTML escaping. Two of Valence's rules go on top:

- a gap with nothing given for it stays as written, `{name}`, so it shows rather than vanishes;
- the full stop after a gap is dropped when what fills it already ends a sentence, so
  `"Failed: {reason}."` with `"Is it gone?"` reads "Failed: Is it gone?".

A `count` is written the language's way, grouped, as in "1,200 episodes".

### What a server sends

Anything a server sends or stores for a person to read is a `Message`:

```json
{
  "code": "server.service.pluginService.thisVersionAsksForMoreThan",
  "message": "This version asks for more than the one installed: reading the library.",
  "values": { "permissions": "reading the library" }
}
```

`message` holds the English with the gaps already filled. A value can itself be a `Message`, so a
reason can sit inside a sentence and still be translated. `code` is `null` for text that isn't ours
to translate. A client that doesn't know the code, such as an older app talking to a newer server,
shows `message`.

An error response keeps the English under `error`, where every client has always read it, and adds
the code and values next to it:

```json
{
  "error": "No such blocked release.",
  "code": "error.requests.noSuchBlockedRelease",
  "values": {}
}
```

`MessageSchema` and `RefusalSchema` describe these in the API contract. A failure that crosses a
`throw` carries its `Message` on a `MessageError`, as `.translatable`.

Log lines and webhook payloads stay in English. They use `.message` or `t`, never a code.

### Sentences with elements in them

In `packages/screens`, a sentence whose gap holds an element, such as a link or a number that
updates, is drawn with `Sentence`:

```tsx
<Sentence words="common.doneOfTotal" fillings={{ done: <FormattedBytes bytes={done} />, total }} />
<Sentence counted="common.count.items" count={n} fillings={{ count: <FormattedNumber value={n} /> }} />
```

The phone and TV clients map `tParts` into keyed fragments the same way.

## Switching language

`t` and the helpers use whatever language i18next was switched to with
`switchLanguage(language, words)`; `currentLanguage()` names it. A server never switches, so
servers, logs and webhooks stay in English. A client switches once, before it draws anything:

- **Which language:** `chooseLanguage(wanted)` takes the device's languages, most wanted first, and
  returns the first Valence has. It matches the base language when the region differs, reads
  Chinese by script (Taiwan and Hong Kong read Traditional) and Portuguese by country (anywhere
  outside Brazil reads European). Somebody can also pick a language on the device under
  Account › Profile › Language. That choice is kept on the device under `valence.language`.
- **Its words:** on the web, the `wordsByLanguage` build plugin serves `virtual:valence-words`.
  `loadWords(language)` fetches that language's words as a chunk of its own, without the notes.
  English is built in. A key a language doesn't translate yet falls back to English.
- **While developing**, an edit to a locale file is sent to the open page over Vite's socket and
  taken with `takeNewWords`, so the words change in place without a reload.
- **Counted words** use i18next's plurals, which pick the form with `Intl.PluralRules` for the
  language (`zero`, `one`, `two`, `few`, `many` or `other`).

A production build keeps only the English keys the code uses (`onlyUsedStrings`).

### Right to left

Arabic and Hebrew are written right to left (`RIGHT_TO_LEFT`). The web client sets
`<html lang dir>` from `directionOf(language)`, and the layout mirrors itself because:

- spacing, positions, alignment, corners and borders use start and end classes (`ms-`, `pe-`,
  `start-`, `text-start`, `rounded-s`, `border-e`…), never left and right. The oxlint rule
  `valence/logical-sides` enforces this in `packages/ui`, `packages/screens`, `apps/web` and
  `apps/desktop`. A centring pair such as `left-1/2 -translate-x-1/2` is fine as it is.
- `Icon` mirrors arrows and chevrons that point along the line of text (`SIDEWAYS_GLYPHS`), so back
  still points back. Play, skip and other media controls stay as they are, as they do everywhere.

## The lint rule

The oxlint rule `valence/no-hard-coded-strings` covers every package and app except the docs,
landing and plugin SDK. It reports:

- a string literal that reads like words for a person: a capitalised phrase, a sentence, or text
  inside JSX or in a label-like property;
- a template with words around its values, such as `` `${count} episodes` `` or `` `${time} left` ``;
- a choice made on whether a number is one, such as `count === 1 ? 'song' : 'songs'`, which
  belongs in `t(key, { count })`.

It skips class names, keys, header names, measures such as `1080p`, style values such as font
stacks, and anything passed to a logger or to one of the helpers above. Where type information is
available, a lower-case literal that is one of the values its type allows, such as
`'every library'` passed where `'one library' | 'every library'` is expected, counts as a key.
Tests are exempt.

Machine values that look like words, such as a cookie's `sameSite`, a user agent, or a mode a
client matches on, take a disable comment with a reason:

```ts
// oxlint-disable-next-line valence/no-hard-coded-strings -- a user agent, read by sites rather than by people
```

## Testing

`src/testing/messageMatchesTranslation.ts` is a Vitest equality tester. When a package's setup file
registers it, `toEqual` accepts a string where a `Message` is expected, as long as that string is
the `Message`'s `message`. Tests can then assert on the words a person sees without repeating the
code and values.
