import { describe, expect, it } from "vitest";
import {
  ProfileCeilingRequestSchema,
  ProfileLibrarySchema,
} from "@ValenceContracts/schemas/ProfileLibraries";

const library = {
  id: "lib-1",
  name: "Films",
  mayView: true,
  maximumAge: 12,
  allowsUnrated: false,
  accountMaximumAge: 15,
};

describe("ProfileLibrarySchema", () => {
  it("refuses an age below nought, above twenty-one or between whole years", () => {
    expect(ProfileLibrarySchema.safeParse({ ...library, maximumAge: -1 }).success).toBe(false);
    expect(ProfileLibrarySchema.safeParse({ ...library, maximumAge: 22 }).success).toBe(false);
    expect(ProfileLibrarySchema.safeParse({ ...library, accountMaximumAge: 12.5 }).success).toBe(
      false,
    );
  });
});

describe("ProfileCeilingRequestSchema", () => {
  it("reads a ceiling and leaves unrated titles out unless said otherwise", () => {
    expect(ProfileCeilingRequestSchema.parse({ maximumAge: 7 })).toEqual({
      maximumAge: 7,
      allowsUnrated: false,
    });
  });

  it("refuses a ceiling with no age, or one out of range", () => {
    expect(ProfileCeilingRequestSchema.safeParse({}).success).toBe(false);
    expect(ProfileCeilingRequestSchema.safeParse({ maximumAge: null }).success).toBe(false);
    expect(ProfileCeilingRequestSchema.safeParse({ maximumAge: 22 }).success).toBe(false);
  });
});
