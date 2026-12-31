import { describe, expect, it, vi } from "vitest";
import { verbatimMessage } from "@ValenceI18n/verbatimMessage";
import { reportUnreadablePaths } from "@ValenceServer/library/unreadable/reportUnreadablePaths";

describe("reportUnreadablePaths", () => {
  it("tells each place the walk could not read, with why", async () => {
    const onProblem = vi.fn();

    await reportUnreadablePaths(
      ["/books/Locked", "/books/Other"],
      (path) => Promise.resolve(verbatimMessage(`no entry to ${path}`)),
      onProblem,
    );

    expect(onProblem.mock.calls).toEqual([
      ["/books/Locked", verbatimMessage("no entry to /books/Locked")],
      ["/books/Other", verbatimMessage("no entry to /books/Other")],
    ]);
  });

  it("tells nothing where the file system cannot find out why", async () => {
    const onProblem = vi.fn();

    await reportUnreadablePaths(["/books/Locked"], undefined, onProblem);

    expect(onProblem).not.toHaveBeenCalled();
  });
});
