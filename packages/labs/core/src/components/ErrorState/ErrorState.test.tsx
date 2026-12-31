import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ErrorState } from "@ValenceLabs/core/components/ErrorState/ErrorState";

describe("ErrorState", () => {
  it("says it quietly, with its own mark and no alert, and offers nothing to press unless asked", () => {
    const { container } = render(
      <ErrorState quiet title="No downloads yet" detail="Download something from its page." />,
    );
    expect(screen.getByText("No downloads yet")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(container.querySelector("[data-tone=quiet]")).not.toBeNull();
    expect(screen.queryByText("The server may be unreachable.")).not.toBeInTheDocument();
  });
});
