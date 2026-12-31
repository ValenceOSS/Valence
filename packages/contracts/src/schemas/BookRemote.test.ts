import { describe, expect, it } from "vitest";
import { NowReadingSchema, ReportNowReadingSchema } from "@ValenceContracts/schemas/BookRemote";

const BOOK_ID = "00000000-0000-4000-8000-000000000001";

describe("BookRemote", () => {
  it("reads a place in a book as a fraction or a page, and refuses one past the end", () => {
    expect(
      ReportNowReadingSchema.parse({
        clientId: "tab-1",
        nowReading: { bookId: BOOK_ID, fraction: null, pageNumber: 12, reportedAtMs: 1 },
      }).nowReading?.pageNumber,
    ).toBe(12);
    expect(
      NowReadingSchema.safeParse({
        bookId: BOOK_ID,
        fraction: 1.5,
        pageNumber: null,
        reportedAtMs: 1,
      }).success,
    ).toBe(false);
  });
});
