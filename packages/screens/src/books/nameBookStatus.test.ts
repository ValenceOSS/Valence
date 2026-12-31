import { describe, expect, it } from "vitest";
import { nameBookStatus } from "@ValenceScreens/books/nameBookStatus";

describe("nameBookStatus", () => {
  it("calls a book read to the end read, and one heard to the end finished", () => {
    expect(nameBookStatus("finished", "read")).toBe("Read");
    expect(nameBookStatus("finished", "heard")).toBe("Finished");
  });

  it("names the stages before the end the same either way", () => {
    expect(nameBookStatus("didNotFinish", "read")).toBe("Did not finish");
    expect(nameBookStatus("inProgress", "heard")).toBe(nameBookStatus("inProgress", "read"));
  });
});
