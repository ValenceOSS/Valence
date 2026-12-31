import { describe, expect, it } from "vitest";
import { titlesFromContents } from "@ValenceServer/chapters/titlesFromContents";

const at = (depth: number, ...titles: string[]) => titles.map((title) => ({ title, depth }));

describe("titlesFromContents", () => {
  it("takes one for each chapter in order, without the pages nobody reads aloud", () => {
    expect(
      titlesFromContents(
        at(0, "Cover", "Copyright", "Prologue", "The Storm", "The Calm", "Acknowledgements"),
        ["Track 1", "Track 2", "Track 3"],
        [],
      ),
    ).toEqual(["Prologue", "The Storm", "The Calm"]);
  });

  it("reads one depth where the book is in parts", () => {
    expect(
      titlesFromContents(
        [...at(0, "Part One"), ...at(1, "Dawn", "Noon"), ...at(0, "Part Two"), ...at(1, "Dusk")],
        ["1", "2", "3"],
        [],
      ),
    ).toEqual(["Dawn", "Noon", "Dusk"]);
  });

  it("goes by number where the audio has more chapters than the text", () => {
    expect(
      titlesFromContents(
        at(0, "Chapter One: Dawn", "Chapter Two: Noon", "Chapter Three: Dusk"),
        ["Opening Credits", "Chapter 1", "Chapter 2", "Chapter 3", "End Credits"],
        [],
      ),
    ).toEqual([
      "Opening Credits",
      "Chapter One: Dawn",
      "Chapter Two: Noon",
      "Chapter Three: Dusk",
      "End Credits",
    ]);
  });

  it("does not go in order where the numbers disagree", () => {
    expect(
      titlesFromContents(
        at(0, "Chapter 1: Dawn", "Chapter 2: Noon", "From the next book"),
        ["Opening Credits", "Chapter 1", "Chapter 2"],
        [],
      ),
    ).toEqual(["Opening Credits", "Chapter 1: Dawn", "Chapter 2: Noon"]);
  });

  it("gives up on numbers that start again", () => {
    expect(
      titlesFromContents(
        at(0, "Chapter 1: Dawn", "Chapter 2: Noon", "Chapter 1: Dusk", "Chapter 2: Night"),
        ["Chapter 1", "Chapter 2", "Chapter 1", "Chapter 2", "End Credits"],
        [],
      ),
    ).toBeNull();
  });

  it("finds nothing where the two do not line up or the text names nothing", () => {
    expect(titlesFromContents(at(0, "Dawn", "Noon"), ["Track 1", "Track 2", "Track 3"], [])).toBe(
      null,
    );
    expect(titlesFromContents(at(0, "1", "2"), ["Track 1", "Track 2"], [])).toBeNull();
  });
});
