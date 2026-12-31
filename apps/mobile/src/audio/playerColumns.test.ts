import { playerColumns } from "@ValenceMobile/audio/playerColumns";

describe("playerColumns", () => {
  it("sets a column beside a panel on a tablet held on its side", () => {
    expect(playerColumns(1194, 834)).toEqual({ isSideBySide: true, across: 560 });
  });

  it("keeps one column, held to a phone’s width, on a tablet held upright", () => {
    expect(playerColumns(834, 1194)).toEqual({ isSideBySide: false, across: 600 });
  });

  it("fills a phone held upright, but for its margins", () => {
    expect(playerColumns(393, 852)).toEqual({ isSideBySide: false, across: 353 });
  });

  it("keeps one column on a phone on its side, too narrow for a panel beside it", () => {
    expect(playerColumns(852, 393)).toEqual({ isSideBySide: false, across: 600 });
  });

  it("sets them side by side only from the width with room for both", () => {
    expect(playerColumns(927, 700)).toEqual({ isSideBySide: false, across: 600 });
    expect(playerColumns(928, 700)).toEqual({ isSideBySide: true, across: 440 });
  });

  it("narrows the column where the screen is only just wide enough, as an opened Duo on its side", () => {
    expect(playerColumns(951, 669)).toEqual({ isSideBySide: true, across: 463 });
  });

  it("leaves out what the phone keeps clear at its sides, as the page does", () => {
    expect(playerColumns(951, 669, 20)).toEqual({ isSideBySide: true, across: 443 });
    expect(playerColumns(951, 669, 24)).toEqual({ isSideBySide: false, across: 600 });
  });

  it("never draws the column wider than its own width, however wide the screen", () => {
    expect(playerColumns(1048, 700)).toEqual({ isSideBySide: true, across: 560 });
  });

  it("keeps one column on a square screen, however wide", () => {
    expect(playerColumns(1200, 1200)).toEqual({ isSideBySide: false, across: 600 });
  });
});
