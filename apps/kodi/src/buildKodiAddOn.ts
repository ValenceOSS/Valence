import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { zipSync } from 'fflate';
import { z } from 'zod';
import { LANGUAGES } from '@ValenceI18n/LANGUAGES';
import { StringsFileSchema } from '@ValenceI18n/StringsFileSchema';
import { addOnIndexOf } from '@ValenceKodi/addOnIndexOf';
import { fillTemplate } from '@ValenceKodi/fillTemplate';
import { handlersNamedIn } from '@ValenceKodi/handlersNamedIn';
import { KODI_LANGUAGES } from '@ValenceKodi/KODI_LANGUAGES';
import { metadataOf } from '@ValenceKodi/metadataOf';
import { numberStrings } from '@ValenceKodi/numberStrings';
import { poFileOf } from '@ValenceKodi/poFileOf';

const APP = join(import.meta.dirname, '..');
const ROOT = join(APP, '..', '..');
const DIST = join(APP, 'dist');
const STRINGS = join(ROOT, 'packages', 'i18n');
const PLUGIN = join(APP, 'plugin.video.valence');
const RELEASES = 'https://github.com/ValenceOSS/Valence/releases/latest/download/';
const LEFT_OUT =
  /(^|\/)(test_[^/]*\.py|__pycache__|\.pytest_cache|\.ruff_cache|[^/]*\.template\.xml|\.DS_Store)(\/|$)/u;
const ADD_ONS = [
  {
    id: 'plugin.video.valence',
    summary: 'kodi.addOn.summary',
    description: 'kodi.addOn.description',
    borrowed: [],
    isAlsoUnversioned: false,
  },
  {
    id: 'repository.valence',
    summary: 'kodi.repository.summary',
    description: 'kodi.repository.description',
    borrowed: ['resources/icon.png', 'resources/fanart.png'],
    isAlsoUnversioned: true,
  },
] as const;

const ManifestSchema = z.object({ '.': z.string().min(1) });

const readStrings = (language: string): Map<string, string> =>
  new Map(
    StringsFileSchema.parse(
      JSON.parse(readFileSync(join(STRINGS, `strings-${language}.json`), 'utf8')),
    ).map((entry) => [entry.handler, entry.text]),
  );

const everyFileIn = (folder: string): string[] =>
  readdirSync(folder).flatMap((name) => {
    const path = join(folder, name);

    return statSync(path).isDirectory() ? everyFileIn(path) : [path];
  });

const sha256Of = (contents: Uint8Array | string): string =>
  `${createHash('sha256').update(contents).digest('hex')}\n`;

const version = ManifestSchema.parse(
  JSON.parse(readFileSync(join(ROOT, '.release-please-manifest.json'), 'utf8')),
)['.'];
const english = readStrings('en');
const known = new Set(english.keys());
const translations = LANGUAGES.map(
  (language) =>
    [
      language,
      KODI_LANGUAGES[language],
      language === 'en' ? english : readStrings(language),
    ] as const,
);

const saidIn = (handler: string): Map<string, string> =>
  new Map(
    translations.flatMap(([language, kodi, translated]) => {
      const theirs = translated.get(handler);

      return theirs !== undefined && (language === 'en' || theirs !== english.get(handler))
        ? [
            [
              kodi.replace(/_(\w+)$/u, (_whole, region: string) => `_${region.toUpperCase()}`),
              theirs,
            ],
          ]
        : [];
    }),
  );

const sources = everyFileIn(PLUGIN).filter(
  (path) => path.endsWith('.py') || path.endsWith('.template.xml'),
);
const numbered = numberStrings([
  ...sources.flatMap((path) => handlersNamedIn(readFileSync(path, 'utf8'), known)),
  ADD_ONS[0].summary,
  ADD_ONS[0].description,
]);

rmSync(join(PLUGIN, 'resources', 'language'), { recursive: true, force: true });

for (const [, kodi, translated] of translations) {
  const folder = join(PLUGIN, 'resources', 'language', `resource.language.${kodi}`);

  mkdirSync(folder, { recursive: true });
  writeFileSync(
    join(folder, 'strings.po'),
    poFileOf({ language: kodi, numbered, english, translated }),
  );
}

const numbers = [...numbered].map(([handler, number]): [string, string] => [
  handler,
  number.toString(),
]);

writeFileSync(
  join(PLUGIN, 'resources', 'settings.xml'),
  fillTemplate(
    readFileSync(join(PLUGIN, 'resources', 'settings.template.xml'), 'utf8'),
    new Map(numbers),
  ),
);
writeFileSync(
  join(PLUGIN, 'resources', 'strings.json'),
  `${JSON.stringify(Object.fromEntries(numbered), null, 2)}\n`,
);
rmSync(DIST, { recursive: true, force: true });
mkdirSync(DIST, { recursive: true });

const index = ADD_ONS.map(({ id, summary, description, borrowed, isAlsoUnversioned }) => {
  const folder = join(APP, id);
  const zip = `${id}-${version}.zip`;
  const addOn = fillTemplate(
    readFileSync(join(folder, 'addon.template.xml'), 'utf8'),
    new Map([
      ['version', version],
      ['zip', zip],
      ['releases', RELEASES],
      ['summaries', metadataOf('summary', saidIn(summary))],
      ['descriptions', metadataOf('description', saidIn(description))],
      ...numbers,
    ]),
  );

  writeFileSync(join(folder, 'addon.xml'), addOn);

  const files = [
    ...everyFileIn(folder)
      .map((path) => relative(folder, path).split('\\').join('/'))
      .filter((path) => !LEFT_OUT.test(path))
      .map((path): [string, Uint8Array] => [`${id}/${path}`, readFileSync(join(folder, path))]),
    ...borrowed.map((path): [string, Uint8Array] => [
      `${id}/${path}`,
      readFileSync(join(PLUGIN, path)),
    ]),
  ];
  const zipped = zipSync(Object.fromEntries(files));

  writeFileSync(join(DIST, zip), zipped);
  writeFileSync(join(DIST, `${zip}.sha256`), sha256Of(zipped));

  if (isAlsoUnversioned) {
    writeFileSync(join(DIST, `${id}.zip`), zipped);
  }

  return addOn;
});
const addOns = addOnIndexOf(index);

writeFileSync(join(DIST, 'addons.xml'), addOns);
writeFileSync(join(DIST, 'addons.xml.sha256'), sha256Of(addOns));
