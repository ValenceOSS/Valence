import { describe, expect, it } from "vitest";
import { AccountListSchema, AccountSchema } from "@ValenceContracts/schemas/Account";
import { ViewerProfileSchema } from "@ValenceContracts/schemas/ViewerProfile";
import { PLUS_JAKARTA_SANS_AS_STORED } from "@ValenceContracts/schemas/LetterFont";

const face = {
  name: "Marques",
  colour: "#3a8ee8",
  avatar: { kind: "initial", font: PLUS_JAKARTA_SANS_AS_STORED },
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const account = {
  id: "user-1",
  name: "Marques",
  email: "marques@valence.local",
  createdAt: "2026-01-01T00:00:00.000Z",
  isBanned: false,
  banReason: null,
  position: 0,
  isAdministrator: true,
  face,
  roles: ["Administrator"],
};

describe("AccountSchema", () => {
  it("holds none of what a viewer profile insists on, which is why reading it as one failed", () => {
    expect(ViewerProfileSchema.safeParse(face).success).toBe(false);
  });

  it("insists a face is said one way or the other, rather than quietly defaulting", () => {
    const faceless = { ...account, face: undefined };

    expect(AccountSchema.safeParse(faceless).success).toBe(false);
  });

  it("takes nobody to be out of reach where the list does not say", () => {
    expect(AccountListSchema.parse({ accounts: [account] }).outOfReach).toEqual([]);
  });
});
