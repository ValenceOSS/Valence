import { shareOf } from "@ValenceMobile/components/APageStack/shareOf";

describe("shareOf", () => {
  it("says how much of the way across a finger has moved", () => {
    expect(shareOf(100, 400)).toBe(0.25);
  });

  it("keeps a move back past the start at none of the way", () => {
    expect(shareOf(-50, 400)).toBe(0);
  });

  it("keeps a move past the far side at all of the way", () => {
    expect(shareOf(600, 400)).toBe(1);
  });

  it("says none of the way across nothing", () => {
    expect(shareOf(100, 0)).toBe(0);
  });
});
