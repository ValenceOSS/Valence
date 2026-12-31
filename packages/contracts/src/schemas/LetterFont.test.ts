import { describe, expect, it } from "vitest";
import {
  LetterFontSchema,
  PLUS_JAKARTA_SANS_AS_STORED,
} from "@ValenceContracts/schemas/LetterFont";

describe("LetterFontSchema", () => {
  it("reads the name the interface face will be stored under as the one it is stored under now", () => {
    expect(LetterFontSchema.parse("plusJakartaSans")).toBe(PLUS_JAKARTA_SANS_AS_STORED);
  });
});
