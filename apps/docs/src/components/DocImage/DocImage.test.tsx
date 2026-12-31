import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DocImage } from "@ValenceDocs/components/DocImage/DocImage";

describe("DocImage", () => {
  it("has no caption where it has no description", () => {
    const { container } = render(<DocImage src="/a.png" />);

    expect(container.querySelectorAll("span")).toHaveLength(1);
  });
});
