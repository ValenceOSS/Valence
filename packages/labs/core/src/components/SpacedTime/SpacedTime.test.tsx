import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SpacedTime } from "@ValenceLabs/core/components/SpacedTime/SpacedTime";

describe("SpacedTime", () => {
  it("reads as the time it was given, with each colon set apart", () => {
    const { container } = render(<SpacedTime time="3:43:52" />);
    expect(container).toHaveTextContent("3:43:52");
    expect(container.querySelectorAll(".mx-\\[0\\.12em\\]")).toHaveLength(2);
  });
});
