import { faceTag } from "./faceTag";

describe("faceTag", () => {
  it("tells one profile’s face from another’s", () => {
    expect(faceTag("profile-1")).not.toBe(faceTag("profile-2"));
  });
});
