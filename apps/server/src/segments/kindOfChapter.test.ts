import { describe, expect, it } from "vitest";
import { kindOfChapter } from "@ValenceServer/segments/kindOfChapter";

const RUNS = 2640;

const EARLY = 60;

const LATE = 2500;

describe("kindOfChapter", () => {
  it("knows an intro by any of the names files give it, in any case or spacing", () => {
    for (const title of [
      "Intro",
      "INTRO",
      "  intro ",
      "Opening",
      "OP",
      "OP1",
      "OP 2",
      "Opening Credits",
      "Opening Titles",
      "Opening Song",
      "Opening Theme",
      "Main Titles",
      "Title Sequence",
      "Theme Song",
      "Intro Song",
      "Chapter 02 - Opening",
      "Chapter 2: Intro",
      "02. Opening",
      "01 - OP",
      "Opening: Gurenge",
      "OP - Unravel",
      "Opening (Part 1)",
      "Opening-Credits",
      "opening_credits",
      "[SponsorBlock]: Intermission/Intro Animation",
      "Vorspann",
      "Générique de début",
      "Créditos iniciales",
      "Sigla iniziale",
      "オープニング",
    ]) {
      expect(kindOfChapter(title, EARLY, RUNS), title).toBe("intro");
    }
  });

  it("knows the credits by any of the names files give them", () => {
    for (const title of [
      "Credits",
      "End Credits",
      "END CREDITS",
      "Ending Credits",
      "Closing Credits",
      "Ending",
      "ED",
      "ED1",
      "ED 02",
      "Ending Theme",
      "Outro",
      "End Titles",
      "Credit Roll",
      "Chapter 12 - End Credits",
      "Chapter 12: Credits.",
      "End-Credits",
      "ED: Kataomoi",
      "[SponsorBlock]: Endcards/Credits",
      "[SponsorBlock]: Outro",
      "Abspann",
      "Générique de fin",
      "Créditos finales",
      "Titoli di coda",
      "エンディング",
    ]) {
      expect(kindOfChapter(title, LATE, RUNS), title).toBe("credits");
    }
  });

  it("reads plain credits or titles near the start as the opening credits", () => {
    expect(kindOfChapter("Credits", EARLY, RUNS)).toBe("intro");
    expect(kindOfChapter("Titles", EARLY, RUNS)).toBe("intro");
    expect(kindOfChapter("Titles", LATE, RUNS)).toBe("credits");
    expect(kindOfChapter("Credits", 1320, RUNS)).toBeNull();
  });

  it("knows a recap and a preview", () => {
    expect(kindOfChapter("Recap", EARLY, RUNS)).toBe("recap");
    expect(kindOfChapter("Previously on Battlestar Galactica", 0, RUNS)).toBe("recap");
    expect(kindOfChapter("Previously...", 0, RUNS)).toBe("recap");
    expect(kindOfChapter("[SponsorBlock]: Preview/Recap", 0, RUNS)).toBe("recap");
    expect(kindOfChapter("Preview", LATE, RUNS)).toBe("preview");
    expect(kindOfChapter("Next Episode Preview", LATE, RUNS)).toBe("preview");
    expect(kindOfChapter("次回予告", LATE, RUNS)).toBe("preview");
  });

  it("never takes story for an intro or the credits", () => {
    for (const title of [
      null,
      "",
      "Chapter 1",
      "Chapter 02",
      "Prologue",
      "Introduction",
      "Opening Scene",
      "The Opening",
      "Epilogue",
      "The End",
      "Credits End",
      "Post-Credits Scene",
      "Mid-credits",
      "After Credits",
      "Part A",
      "Ending of the World",
    ]) {
      expect(kindOfChapter(title, EARLY, RUNS), String(title)).toBeNull();
      expect(kindOfChapter(title, LATE, RUNS), String(title)).toBeNull();
    }
  });
});
