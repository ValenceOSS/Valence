import { describe, expect, it } from "vitest";
import { problemsWithEnglish } from "@ValenceI18n/problemsWithEnglish";

/**
 * A note for every key, so a test can be about the words alone.
 *
 * @param english - The words.
 * @returns A note for each key.
 */
const notesFor = (english: Record<string, string>) =>
  Object.fromEntries(Object.keys(english).map((key) => [key, "Where it is used."]));

/**
 * The problems with some English words, each with its note.
 *
 * @param english - The words.
 * @returns The problems.
 */
const problemsWith = (english: Record<string, string>) =>
  problemsWithEnglish(english, notesFor(english));

describe("problemsWithEnglish", () => {
  it("finds nothing wrong with sorted, distinct strings whose counts have both forms", () => {
    expect(
      problemsWith({
        "common.cancel": "Cancel",
        "common.episodes.one": "{count} episode",
        "common.episodes.other": "{count} episodes",
      }),
    ).toEqual([]);
  });

  it("refuses the same words under two keys, so one string is translated once", () => {
    expect(problemsWith({ "common.cancel": "Cancel", "dialog.cancel": "Cancel" })).toEqual([
      'dialog.cancel says the same as common.cancel: "Cancel"',
    ]);
  });

  it("lets the two forms of one counted string read the same", () => {
    expect(
      problemsWith({ "common.more.one": "{count} more", "common.more.other": "{count} more" }),
    ).toEqual([]);
  });

  it("refuses keys out of order", () => {
    expect(problemsWith({ "common.save": "Save", "common.cancel": "Cancel" })).toEqual([
      "common.cancel comes before common.save in key order",
    ]);
  });

  it("refuses a count with only one of its two English forms", () => {
    expect(
      problemsWith({ "common.films.other": "{count} films", "common.songs.one": "{count} song" }),
    ).toEqual([
      "common.films.other has no .one beside it",
      "common.songs.one has no .other beside it",
    ]);
  });

  it("refuses words with no note for translators, and a note with no words", () => {
    expect(
      problemsWithEnglish({ "common.cancel": "Cancel" }, { "common.close": "Closes a dialog." }),
    ).toEqual([
      "common.cancel has no note for translators",
      "common.close has a note but no words",
    ]);
  });
});
