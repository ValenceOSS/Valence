import { thePhonesReach } from "@ValenceMobile/platform/thePhonesReach";

describe("thePhonesReach", () => {
  it("lets go of the listener it took", () => {
    expect(() => thePhonesReach().whenChanged(() => undefined)()).not.toThrow();
  });
});
