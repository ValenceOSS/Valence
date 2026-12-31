import { thePhonesMusicOut } from "@ValenceMobile/music/thePhonesMusicOut";

describe("thePhonesMusicOut", () => {
  it("says so in a build that cannot play music", () => {
    expect(() => thePhonesMusicOut(null)).toThrow("This build of Valence cannot play music.");
  });
});
