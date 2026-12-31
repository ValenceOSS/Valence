import { arrangeAroundTheOwner } from "@ValenceMobile/components/AWhoIsWatching/arrangeAroundTheOwner";

const aProfile = (name: string, isOwner = false) => ({ name, isOwner });

describe("arrangeAroundTheOwner", () => {
  it("puts the owner in the middle, the next to the right and the one after to the left", () => {
    const { arranged, ownerAt } = arrangeAroundTheOwner([
      aProfile("Mia"),
      aProfile("Dan", true),
      aProfile("Sam"),
      aProfile("Ivy"),
      aProfile("Leo"),
    ]);

    expect(arranged.map((profile) => profile.name)).toEqual(["Leo", "Sam", "Dan", "Mia", "Ivy"]);
    expect(ownerAt).toBe(2);
  });

  it("puts the owner first where there is only one more", () => {
    const { arranged, ownerAt } = arrangeAroundTheOwner([aProfile("Mia"), aProfile("Dan", true)]);

    expect(arranged.map((profile) => profile.name)).toEqual(["Dan", "Mia"]);
    expect(ownerAt).toBe(0);
  });

  it("keeps the server’s order where nobody owns the account", () => {
    const profiles = [aProfile("Mia"), aProfile("Sam")];
    const { arranged, ownerAt } = arrangeAroundTheOwner(profiles);

    expect(arranged).toEqual(profiles);
    expect(arranged).not.toBe(profiles);
    expect(ownerAt).toBe(0);
  });
});
