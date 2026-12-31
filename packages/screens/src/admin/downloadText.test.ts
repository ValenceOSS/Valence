import { afterEach, describe, expect, it, vi } from "vitest";
import { downloadText } from "@ValenceScreens/admin/downloadText";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("downloadText", () => {
  it("hands over a file named as asked", () => {
    const clicked: string[] = [];

    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:one");
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function click(
      this: HTMLAnchorElement,
    ) {
      clicked.push(this.download);
    });

    downloadText("valence-log.txt", "a line");

    expect(clicked).toStrictEqual(["valence-log.txt"]);
  });
});
