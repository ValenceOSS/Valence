import { leavingTheFilmFor } from "@ValenceTv/navigation/leavingTheFilmFor";

const PERSON = { kind: "person", personId: 7, mood: null } as const;

describe("leavingTheFilmFor", () => {
  it("goes back to the film where it was left, outside the party", () => {
    expect(
      leavingTheFilmFor(
        [
          { kind: "film", mediaId: "one", mood: null },
          { kind: "play", mediaId: "one", startSeconds: 0, carriedOn: 0, invitedTo: "party" },
        ],
        PERSON,
        1234.6,
      ),
    ).toEqual([
      { kind: "film", mediaId: "one", mood: null },
      { kind: "play", mediaId: "one", startSeconds: 1234, carriedOn: 0 },
      PERSON,
    ]);
  });

  it("only opens the page where no film is playing", () => {
    expect(leavingTheFilmFor([], PERSON, 5)).toEqual([PERSON]);
  });
});
