import { render, screen } from "@testing-library/react";
import { Film } from "@keyline-icons/react";
import { describe, expect, it } from "vitest";
import { EmptyState } from "@ValenceLabs/core/components/EmptyState/EmptyState";

describe("EmptyState", () => {
  it("announces an empty state that is a failure", () => {
    render(<EmptyState icon={Film} title="Could not load films" tone="error" />);
    expect(screen.getByRole("alert")).toHaveTextContent("Could not load films");
  });
});
