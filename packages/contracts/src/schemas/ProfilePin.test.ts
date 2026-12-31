import { describe, expect, it } from "vitest";
import {
  ChooseProfileSchema,
  PinSchema,
  ProfileChoiceRefusalSchema,
  ProfilePinChangeSchema,
} from "@ValenceContracts/schemas/ProfilePin";

describe("PinSchema", () => {
  it("refuses fewer than four digits or more than four", () => {
    expect(PinSchema.safeParse("123").success).toBe(false);
    expect(PinSchema.safeParse("12345").success).toBe(false);
  });

  it("refuses anything that is not a digit", () => {
    expect(PinSchema.safeParse("12a4").success).toBe(false);
    expect(PinSchema.safeParse(" 1234").success).toBe(false);
    expect(PinSchema.safeParse("").success).toBe(false);
  });
});

describe("ChooseProfileSchema", () => {
  it("reads a choice with a PIN, whatever it holds, so a wrong one is refused by the server", () => {
    expect(ChooseProfileSchema.parse({ pin: "not a pin" }).pin).toBe("not a pin");
  });

  it("refuses a PIN longer than anybody would type", () => {
    expect(ChooseProfileSchema.safeParse({ pin: "1".repeat(65) }).success).toBe(false);
  });

  it("reads a new PIN only where it is one", () => {
    expect(ChooseProfileSchema.parse({ newPin: "4321" }).newPin).toBe("4321");
    expect(ChooseProfileSchema.safeParse({ newPin: "43" }).success).toBe(false);
  });

  it("reads what the app understands a refusal to need, values it does not know among them", () => {
    expect(
      ChooseProfileSchema.parse({ understands: ["pin", "newPinWithPassword", "later"] })
        .understands,
    ).toEqual(["pin", "newPinWithPassword", "later"]);
    expect(ChooseProfileSchema.safeParse({ understands: "pin" }).success).toBe(false);
  });
});

describe("ProfilePinChangeSchema", () => {
  it("insists the PIN is said one way or the other", () => {
    expect(ProfilePinChangeSchema.safeParse({}).success).toBe(false);
    expect(ProfilePinChangeSchema.safeParse({ pin: "abcd" }).success).toBe(false);
  });
});

describe("ProfileChoiceRefusalSchema", () => {
  it("reads a refusal that needs nothing, as an ordinary refusal", () => {
    const refusal = ProfileChoiceRefusalSchema.parse({ error: "No" });

    expect(refusal.needs).toBeUndefined();
    expect(refusal.code).toBeNull();
  });
});
