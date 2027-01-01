import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DocCallout } from "@ValenceDocs/components/DocCallout/DocCallout";

describe("DocCallout", () => {
  it.each(["warning", "danger"] as const)("announces a %s", (tone) => {
    render(
      <DocCallout title="This deletes your data" tone={tone}>
        There is no undo.
      </DocCallout>,
    );

    expect(screen.getByRole("alert")).toHaveTextContent("This deletes your dataThere is no undo.");
  });

  it("says a quiet note without announcing it", () => {
    render(<DocCallout title="Check what it writes" />);

    expect(screen.getByText("Check what it writes")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
