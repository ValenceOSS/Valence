import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LogLevelBadge } from "@ValenceScreens/components/LogLevelBadge/LogLevelBadge";

describe("LogLevelBadge", () => {
  it("calls a warning a warning, and an error an error", () => {
    render(
      <>
        <LogLevelBadge level="warn" />
        <LogLevelBadge level="error" />
      </>,
    );

    expect(screen.getByText("Warning")).toBeInTheDocument();
    expect(screen.getByText("Error")).toBeInTheDocument();
  });
});
