import { besideTheTabs } from "@ValenceMobile/components/TheTabs/besideTheTabs";

describe("besideTheTabs", () => {
  it("finds no room beside the tabs on a tablet held upright", () => {
    expect(besideTheTabs(834, 20)).toBeNull();
  });

  it("finds no room where the player would be narrower than it can be drawn", () => {
    expect(besideTheTabs(1043, 20)).toBeNull();
  });

  it("fits the player at its narrowest where there is just room for it", () => {
    expect(besideTheTabs(1044, 20)).toEqual({ playerFrom: 20, playerWide: 280, middle: 41 });
  });

  it("fills the room from the margin to just before the tabs", () => {
    expect(besideTheTabs(1194, 20)).toEqual({ playerFrom: 20, playerWide: 355, middle: 41 });
  });

  it("keeps the player to its widest on a wider screen, just before the tabs", () => {
    expect(besideTheTabs(1366, 20)).toEqual({ playerFrom: 61, playerWide: 400, middle: 41 });
  });

  it("starts the player on a whole point", () => {
    expect(besideTheTabs(1367, 20)?.playerFrom).toBe(62);
  });

  it("lifts the tabs’ middle with what is kept clear at the foot of the screen", () => {
    expect(besideTheTabs(1366, 50)?.middle).toBe(63);
  });

  it("keeps the tabs off the very foot of a screen that keeps nothing clear", () => {
    expect(besideTheTabs(1366, 0)?.middle).toBe(41);
  });

  it.each([
    ["an iPad mini held upright", 744],
    ["an iPad mini held on its side", 1133],
    ["an 11-inch iPad held upright", 834],
    ["an 11-inch iPad held on its side", 1194],
    ["a 13-inch iPad held upright", 1032],
    ["a 13-inch iPad held on its side", 1376],
    ["half of a 13-inch iPad on its side, in Split View", 684],
    ["two thirds of a 13-inch iPad on its side, in Split View", 912],
  ])("puts the player beside the tabs on %s only where it fits", (_, wide) => {
    const beside = besideTheTabs(wide, 20);

    expect(beside === null ? null : beside.playerWide >= 280).toBe(wide >= 1044 ? true : null);
  });
});
