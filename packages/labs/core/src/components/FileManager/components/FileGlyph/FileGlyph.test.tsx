import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FileGlyph } from "@ValenceLabs/core/components/FileManager/components/FileGlyph/FileGlyph";

describe("FileGlyph", () => {
  it("shows a thumbnail when large and the kind when small", () => {
    const entry = { id: "a", name: "a.jpg", kind: "image" as const, thumbnail: "/a.jpg" };
    const { container, rerender } = render(<FileGlyph entry={entry} size="xl" />);
    expect(container.querySelector("img")).toHaveAttribute(
      "src",
      expect.stringContaining("/a.jpg"),
    );
    rerender(<FileGlyph entry={entry} />);
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("svg")).not.toBeNull();
  });
});
