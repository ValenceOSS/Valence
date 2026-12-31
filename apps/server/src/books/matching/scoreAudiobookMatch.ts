import { titleWordsOf } from "@ValenceServer/books/matching/titleWordsOf";
import type { AudiobookMatch } from "@ValenceContracts/schemas/AudiobookMatch";

const CLOSE_LENGTH = 0.03;

const FAR_LENGTH = 0.1;

type MatchSubject = {
  title: string;
  authors: readonly string[];
  narrators: readonly string[];
  seconds: number | null;
  asin: string | null;
};

/**
 * A person's name as it is compared: lower case, without accents or punctuation, so "J. R. R.
 * Tolkien" and "JRR Tolkien" are told apart only by their initials' spacing, which is dropped too.
 *
 * @param name - The name.
 * @returns Its letters, spaced.
 */
const nameWordsOf = (name: string): string =>
  name
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

/**
 * How many of one list of people are in the other, by whole name or, failing that, by surname.
 *
 * @param ours - Who the shelf names.
 * @param theirs - Who the listing names.
 * @returns 1 for a whole name in both, 0.6 for a shared surname, otherwise 0.
 */
const peopleAgree = (ours: readonly string[], theirs: readonly string[]): number => {
  const mine = ours.map(nameWordsOf).filter((name) => name !== "");
  const yours = theirs.map(nameWordsOf).filter((name) => name !== "");

  if (mine.some((name) => yours.includes(name))) {
    return 1;
  }

  const surnames = new Set(yours.map((name) => name.split(" ").at(-1) ?? ""));

  return mine.some((name) => surnames.has(name.split(" ").at(-1) ?? "")) ? 0.6 : 0;
};

/**
 * How sure it is that a recording a catalogue found is the audiobook on the shelf, from 0 to 100.
 * The same ASIN is certain. Otherwise the title carries most of it — the same words, or one inside the
 * other, and a title sharing no words with the book's is no match at all, however the rest agrees —
 * then who wrote it, who reads it, and how long it lasts against the files, which is what
 * tells one recording of a book from another: within a few percent counts for it, far off counts
 * against it.
 *
 * @param subject - The audiobook on the shelf.
 * @param match - The recording found.
 * @returns The score.
 */
const scoreAudiobookMatch = (subject: MatchSubject, match: AudiobookMatch): number => {
  if (subject.asin !== null && match.asin !== null && subject.asin === match.asin) {
    return 100;
  }

  const ours = titleWordsOf(subject.title);
  const theirs = titleWordsOf(match.title);

  if (ours === "" || theirs === "") {
    return 0;
  }

  const shared = ours.split(" ").filter((word) => theirs.split(" ").includes(word)).length;

  if (shared === 0) {
    return 0;
  }
  const overlap = shared / Math.max(ours.split(" ").length, theirs.split(" ").length);
  const title =
    ours === theirs ? 50 : ours.includes(theirs) || theirs.includes(ours) ? 38 : overlap * 35;
  const authors =
    subject.authors.length === 0 ? 10 : peopleAgree(subject.authors, match.authors) * 25;
  const narrators =
    subject.narrators.length === 0 ? 5 : peopleAgree(subject.narrators, match.narrators) * 15;
  const gap =
    subject.seconds === null || match.runtimeSeconds === null || subject.seconds === 0
      ? null
      : Math.abs(subject.seconds - match.runtimeSeconds) / subject.seconds;
  const length = gap === null ? 0 : gap <= CLOSE_LENGTH ? 10 : gap <= FAR_LENGTH ? 0 : -20;
  const abridged = match.isAbridged ? -10 : 0;

  return Math.round(Math.max(0, Math.min(99, title + authors + narrators + length + abridged)));
};

export type { MatchSubject };

export { scoreAudiobookMatch };
