import { AUDIOBOOK_FIELDS } from '@ValenceContracts/schemas/AudiobookMatch';
import { pickConfidentMatch } from '@ValenceServer/books/matching/pickConfidentMatch';
import { scoreAudiobookMatch } from '@ValenceServer/books/matching/scoreAudiobookMatch';
import { findSayingWhy } from '@ValenceServer/sources/findSayingWhy';
import {
  applyAudiobookMatchRoute,
  autoMatchAudiobookRoute,
  previewAudiobookMatchRoute,
  searchAudiobookMatchesRoute,
} from '@ValenceServer/routes/AudiobookMatchRoute';
import { formatDuration } from '@ValenceCore/functions/formatDuration';
import type {
  AudiobookField,
  AudiobookMatch,
  AudiobookMatchRow,
  AudiobookSource,
} from '@ValenceContracts/schemas/AudiobookMatch';
import type { AppContext } from '@ValenceServer/api/AppContext';
import type { AudiobookCatalogue } from '@ValenceServer/books/matching/AudiobookCatalogue';
import type { AudiobookFound } from '@ValenceServer/books/matching/AudiobookFound';
import type { BookMatchSubject } from '@ValenceServer/books/matching/BookMatchSubject';
import type { MatchedChapter } from '@ValenceServer/books/matching/MatchedChapter';
import type { MatchSubject } from '@ValenceServer/books/matching/scoreAudiobookMatch';
import type { OpenAPIHono } from '@hono/zod-openapi';
import { refuse } from '@ValenceI18n/refuse';

const NOT_FOR_YOU = refuse('common.thatIsForAdministrators');

const NO_SUCH_BOOK = refuse('error.common.noSuchBook');

const CLOSE_LENGTH = 0.03;

const CANDIDATES_KEPT = 5;

const ASIN = /\b(B0[0-9A-Z]{8}|\d{9}[\dX])\b/u;

/**
 * The Audible id in what somebody pasted: the id itself, or a link to the recording's page.
 *
 * @param text - What was pasted.
 * @returns The id, or nothing.
 */
const asinIn = (text: string): string | null => ASIN.exec(text.toUpperCase())?.[1] ?? null;

/**
 * Whether a recording lasts as long as the files on the shelf, near enough that its chapter times
 * line up with them.
 *
 * @param seconds - How long the files last, where known.
 * @param runtime - How long the recording lasts, where known.
 * @returns Whether they agree.
 */
const lastsAsLong = (seconds: number | null, runtime: number | null): boolean =>
  seconds !== null && runtime !== null && Math.abs(seconds - runtime) / seconds <= CLOSE_LENGTH;

/**
 * A recording as it is offered to choose from, without what is only read when it is applied.
 *
 * @param found - The recording.
 * @returns What is shown of it.
 */
const matchOf = (found: AudiobookFound): AudiobookMatch => ({
  source: found.source,
  id: found.id,
  asin: found.asin,
  title: found.title,
  subtitle: found.subtitle,
  authors: found.authors,
  narrators: found.narrators,
  series: found.series,
  year: found.year,
  runtimeSeconds: found.runtimeSeconds,
  language: found.language,
  publisher: found.publisher,
  coverUrl: found.coverUrl,
  isAbridged: found.isAbridged,
});

/**
 * The audiobook on the shelf as a match is scored against it.
 *
 * @param subject - The audiobook.
 * @returns What a score needs of it.
 */
const scoredOf = (subject: BookMatchSubject): MatchSubject => ({
  title: subject.book.title,
  authors: subject.book.authors ?? [],
  narrators: subject.book.narrators ?? [],
  seconds: subject.seconds,
  asin: subject.asin,
});

/**
 * A list of names written out, or nothing for none.
 *
 * @param names - The names.
 * @returns Them, separated by commas.
 */
const listed = (names: readonly string[] | null | undefined): string | null =>
  names === null || names === undefined || names.length === 0 ? null : names.join(', ');

/**
 * A series and the place in it written out, or nothing for none.
 *
 * @param series - The series.
 * @returns Its name, with its place after a number sign.
 */
const seriesOf = (
  series: { name: string; position: number | null } | null | undefined,
): string | null =>
  series === null || series === undefined
    ? null
    : series.position === null
      ? series.name
      : `${series.name} #${series.position.toString()}`;

/**
 * Each field of the audiobook as it is now beside what the recording would make it, the cover's
 * new value its address, and a chapters row only where the recording's chapters can be taken.
 *
 * @param subject - The audiobook.
 * @param found - The recording.
 * @param chapterCount - How many chapters can be taken from it.
 * @returns The rows.
 */
const rowsOf = (
  subject: BookMatchSubject,
  found: AudiobookFound,
  chapterCount: number,
): AudiobookMatchRow[] => {
  const { book } = subject;
  const values: Record<AudiobookField, [string | null, string | null]> = {
    title: [book.title, found.title],
    subtitle: [book.subtitle ?? null, found.subtitle],
    authors: [listed(book.authors), listed(found.authors)],
    narrators: [listed(book.narrators), listed(found.narrators)],
    series: [seriesOf(book.series), seriesOf(found.series)],
    overview: [book.overview, found.overview],
    genres: [listed(book.genres), listed(found.genres)],
    year: [book.year?.toString() ?? null, found.year?.toString() ?? null],
    publisher: [book.publisher ?? null, found.publisher],
    language: [book.language ?? null, found.language],
    cover: [null, found.coverUrl],
    chapters: [null, chapterCount === 0 ? null : chapterCount.toString()],
  };

  return AUDIOBOOK_FIELDS.filter((field) => field !== 'chapters' || chapterCount > 0).map(
    (field) => ({
      field,
      current: values[field][0],
      next: values[field][1],
    }),
  );
};

/**
 * The chapters a recording can give an audiobook: those Audnexus keeps for its ASIN, where the
 * recording lasts as long as the files, so their times fall where the files' do.
 *
 * @param catalogue - The catalogues.
 * @param subject - The audiobook.
 * @param found - The recording.
 * @returns The chapters, or nothing.
 */
const chaptersFor = async (
  catalogue: AudiobookCatalogue,
  subject: BookMatchSubject,
  found: AudiobookFound,
): Promise<MatchedChapter[] | null> => {
  if (found.asin === null || subject.seconds === null) {
    return null;
  }

  const read = await catalogue.chapters(found.asin);

  return read !== null && lastsAsLong(subject.seconds, read.runtimeSeconds ?? found.runtimeSeconds)
    ? read.chapters
    : null;
};

/**
 * Registers the endpoints an administrator matches an audiobook to a recording with — searching
 * Audible, or Hardcover with the household's key; comparing a recording with the book field by
 * field; taking the fields chosen; and matching on its own where one recording clearly fits — so the
 * book stops depending on whatever its files happen to say.
 *
 * @param app - The application to register them on.
 * @param context - What they are answered with.
 */
const serveAudiobookMatching = (app: OpenAPIHono, context: AppContext): void => {
  const { books, audiobookCatalogue: catalogue, requires, log } = context;
  const mayMatch = (headers: Headers): Promise<boolean> => requires(headers, 'media.override');

  app.openapi(searchAudiobookMatchesRoute, async (asked) => {
    if (
      books === undefined ||
      catalogue === undefined ||
      !(await mayMatch(asked.req.raw.headers))
    ) {
      return asked.json(NOT_FOR_YOU, 404);
    }

    const subject = await books.readMatchSubject(asked.req.valid('param').bookId);

    if (subject === null) {
      return asked.json(NO_SUCH_BOOK, 404);
    }

    const query = asked.req.valid('query');
    const available = await catalogue.sources();
    const typed = query.keywords?.trim() ?? '';
    const typedAsin = /^\S+$/u.test(typed) ? asinIn(typed) : null;
    const askOf = (source: AudiobookSource) =>
      typedAsin !== null
        ? { asin: typedAsin }
        : typed !== ''
          ? { keywords: typed }
          : subject.asin !== null && source === 'audible'
            ? { asin: subject.asin }
            : {
                title: subject.book.title,
                ...(subject.book.authors?.[0] === undefined
                  ? {}
                  : { author: subject.book.authors[0] }),
              };
    const searching = (query.source === undefined ? available : [query.source]).filter(
      (source) => typedAsin === null || source === 'audible',
    );
    const searched = await Promise.all(
      searching.map((source) => findSayingWhy(() => catalogue.search(source, askOf(source)))),
    );
    const found = searched.flatMap((one) => one.found);
    const refusal =
      found.length === 0 ? (searched.find((one) => one.refusal !== null)?.refusal ?? null) : null;

    if (refusal !== null) {
      return asked.json(refusal, 503);
    }

    const scored = scoredOf(subject);

    return asked.json(
      {
        matches: found
          .map((one) => ({ one, score: scoreAudiobookMatch(scored, one) }))
          .toSorted((one, other) => other.score - one.score)
          .map(({ one }) => matchOf(one)),
        filesSeconds: subject.seconds,
        files: subject.files,
        sources: available,
      },
      200,
    );
  });

  app.openapi(previewAudiobookMatchRoute, async (asked) => {
    if (
      books === undefined ||
      catalogue === undefined ||
      !(await mayMatch(asked.req.raw.headers))
    ) {
      return asked.json(NOT_FOR_YOU, 404);
    }

    const { bookId, source, matchId } = asked.req.valid('param');
    const subject = await books.readMatchSubject(bookId);
    const found = subject === null ? null : await catalogue.find(source, matchId);

    if (subject === null || found === null) {
      return asked.json(NO_SUCH_BOOK, 404);
    }

    const chapters = await chaptersFor(catalogue, subject, found);

    return asked.json(
      {
        match: matchOf(found),
        rows: rowsOf(subject, found, chapters?.length ?? 0),
        chapterCount: chapters?.length ?? 0,
      },
      200,
    );
  });

  app.openapi(applyAudiobookMatchRoute, async (asked) => {
    if (
      books === undefined ||
      catalogue === undefined ||
      !(await mayMatch(asked.req.raw.headers))
    ) {
      return asked.json(NOT_FOR_YOU, 404);
    }

    const { bookId } = asked.req.valid('param');
    const choice = asked.req.valid('json');
    const subject = await books.readMatchSubject(bookId);
    const found = subject === null ? null : await catalogue.find(choice.source, choice.id);

    if (subject === null || found === null) {
      return asked.json(NO_SUCH_BOOK, 404);
    }

    const takesCover = choice.fields.includes('cover');
    const coverOwner =
      !takesCover || choice.coverFrom === undefined
        ? found
        : choice.coverFrom.source === found.source && choice.coverFrom.id === found.id
          ? found
          : await catalogue.find(choice.coverFrom.source, choice.coverFrom.id);
    const cover =
      takesCover && coverOwner?.coverUrl !== null && coverOwner?.coverUrl !== undefined
        ? await catalogue.picture(coverOwner.coverUrl)
        : null;
    const applied = await books.applyAudiobookMatch(
      bookId,
      coverOwner === null || coverOwner === found
        ? found
        : { ...found, coverUrl: coverOwner.coverUrl },
      {
        fields: choice.fields,
        cover,
        chapters: choice.fields.includes('chapters')
          ? await chaptersFor(catalogue, subject, found)
          : null,
      },
    );

    if (applied) {
      log?.info(
        'catalogue',
        `Audiobook matching: "${subject.book.title}" matched by hand to "${found.title}" read by ${found.narrators.join(', ') || 'nobody named'} (${found.source} ${found.id}), taking ${choice.fields.join(', ') || 'nothing'}${coverOwner !== null && coverOwner !== found ? `, with the cover of ${coverOwner.source} ${coverOwner.id}` : ''}`,
      );
    }

    return applied ? asked.json({ corrected: true }, 200) : asked.json(NO_SUCH_BOOK, 404);
  });

  app.openapi(autoMatchAudiobookRoute, async (asked) => {
    if (
      books === undefined ||
      catalogue === undefined ||
      !(await mayMatch(asked.req.raw.headers))
    ) {
      return asked.json(NOT_FOR_YOU, 404);
    }

    const { bookId } = asked.req.valid('param');
    const subject = await books.readMatchSubject(bookId);

    if (subject === null) {
      return asked.json(NO_SUCH_BOOK, 404);
    }

    const title = `"${subject.book.title}"`;
    const byAsin = subject.asin === null ? null : await catalogue.find('audible', subject.asin);
    const byWords = {
      title: subject.book.title,
      ...(subject.book.authors?.[0] === undefined ? {} : { author: subject.book.authors[0] }),
    };
    const onAudible =
      byAsin === null ? await findSayingWhy(() => catalogue.search('audible', byWords)) : null;
    const searched = byAsin === null ? (onAudible?.found ?? []) : [byAsin];
    const onHardcover =
      searched.length > 0 || !(await catalogue.sources()).includes('hardcover')
        ? null
        : await findSayingWhy(() => catalogue.search('hardcover', byWords));
    const candidates = onHardcover?.found ?? searched;
    const trouble = [onAudible?.refusal, onHardcover?.refusal].filter(
      (one) => one !== null && one !== undefined,
    );

    if (subject.asin !== null && byAsin === null) {
      log?.info(
        'catalogue',
        `Audiobook matching: ${title} names ASIN ${subject.asin}, which Audible does not know, so it was searched for instead`,
      );
    }

    for (const one of trouble) {
      log?.warn(
        'catalogue',
        `Audiobook matching: ${title} could not be searched for: ${one.error}`,
      );
    }

    const scored = scoredOf(subject);
    const ranked = candidates
      .map((one) => ({ one, score: scoreAudiobookMatch(scored, one) }))
      .filter((one) => one.score > 0)
      .toSorted((one, other) => other.score - one.score)
      .slice(0, CANDIDATES_KEPT);
    const picked = pickConfidentMatch(scored, candidates);
    const isSure = picked !== null && picked.isSure;

    if (picked !== null && !picked.isSure) {
      await books.setMatchState(bookId, 'review');
    }

    if (picked === null && subject.book.match?.state === 'review') {
      await books.setMatchState(bookId, null);
    }

    const cover =
      isSure && picked.match.coverUrl !== null
        ? await catalogue.picture(picked.match.coverUrl)
        : null;
    const chapters = isSure ? await chaptersFor(catalogue, subject, picked.match) : null;

    if (isSure) {
      await books.applyAudiobookMatch(bookId, picked.match, {
        fields: AUDIOBOOK_FIELDS,
        cover,
        chapters,
      });
    }

    log?.info(
      'catalogue',
      `Audiobook matching: ${title} — ${
        byAsin !== null
          ? `looked up its ASIN ${subject.asin ?? ''} on Audible`
          : `searched ${onHardcover === null ? 'Audible' : 'Audible, then Hardcover'} by "${[byWords.title, byWords.author ?? ''].join(' ').trim()}"`
      }; ${
        picked === null
          ? 'found nothing'
          : picked.isSure
            ? `matched to "${picked.match.title}" read by ${picked.match.narrators.join(', ') || 'nobody named'} (${picked.match.source} ${picked.match.id}), score ${picked.score.toString()}; ${cover === null ? 'no cover' : 'cover taken'}, ${chapters === null ? 'no chapter names' : `${chapters.length.toString()} chapter names`}`
            : `found ${candidates.length.toString()}, not sure enough (best ${picked.score.toString()}, next ${(ranked[1]?.score ?? 0).toString()}), left for a look`
      }`,
    );

    log?.debug(
      'catalogue',
      `Audiobook matching: ${title} — its files last ${subject.seconds === null ? 'an unknown time' : formatDuration(subject.seconds)}, read by ${(subject.book.narrators ?? []).join(', ') || 'nobody named'}`,
    );

    for (const { one, score } of ranked) {
      log?.debug(
        'catalogue',
        `Audiobook matching: ${title} — scored ${score.toString()}: "${one.title}" read by ${one.narrators.join(', ') || 'nobody named'}, ${one.runtimeSeconds === null ? 'length unknown' : formatDuration(one.runtimeSeconds)}${one.isAbridged ? ', abridged' : ''} (${one.source} ${one.id})`,
      );
    }

    const kept = {
      candidates: ranked.map(({ one }) => matchOf(one)),
      filesSeconds: subject.seconds,
      files: subject.files,
    };

    return asked.json(
      picked === null
        ? { outcome: 'none' as const, match: null, score: null, ...kept }
        : {
            outcome: picked.isSure ? ('matched' as const) : ('review' as const),
            match: matchOf(picked.match),
            score: picked.score,
            ...kept,
          },
      200,
    );
  });
};

export { serveAudiobookMatching };
