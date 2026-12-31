import { describe, expect, it } from "vitest";
import { bookStatusOf } from "@ValenceClient/books/bookStatusOf";

describe("bookStatusOf", () => {
  it("has a book nobody opened as not started", () => {
    expect(bookStatusOf(undefined, undefined)).toBe("notStarted");
  });

  it("has a book with a place in it as in progress, even out of the continue row", () => {
    expect(bookStatusOf(undefined, { isFinished: false })).toBe("inProgress");
    expect(bookStatusOf({ status: "dismissed" }, { isFinished: false })).toBe("inProgress");
  });

  it("has a book got to the end of, or marked so, as finished", () => {
    expect(bookStatusOf(undefined, { isFinished: true })).toBe("finished");
    expect(bookStatusOf({ status: "finished" }, undefined)).toBe("finished");
  });

  it("has a book put aside as not finished", () => {
    expect(bookStatusOf({ status: "paused" }, { isFinished: false })).toBe("didNotFinish");
  });
});
