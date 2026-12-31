import { describe, expect, it } from "vitest";
import { hiddenAddressOf } from "@ValenceContracts/schemas/Hidden";

const ID = "9c858901-8a57-4791-81fe-4c455b099bc9";

describe("where a subject’s hiding is reached", () => {
  it.each([
    ["item", `/api/media/${ID}/hidden`],
    ["series", `/api/series/${ID}/hidden`],
    ["library", `/api/libraries/${ID}/hidden`],
  ] as const)("puts a %s under the address that thing already has", (kind, expected) => {
    expect(hiddenAddressOf({ kind, subjectId: ID })).toBe(expected);
  });
});
