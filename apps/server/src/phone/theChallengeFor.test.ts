import { describe, expect, it } from "vitest";
import { theChallengeFor } from "@ValenceServer/phone/theChallengeFor";

describe("theChallengeFor", () => {
  it("is what the phone works out on its own side, byte for byte", () => {
    expect(theChallengeFor("abc")).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
  });
});
