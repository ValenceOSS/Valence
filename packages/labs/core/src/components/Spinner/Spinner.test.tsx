import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";

describe("Spinner", () => {
  it("says something is happening", () => {
    render(<Spinner label="Loading" />);
    expect(screen.getByRole("status", { name: "Loading" })).toBeInTheDocument();
  });

  it("says how far along it is when it knows", () => {
    render(<Spinner label="Transcoding" progress={0.5} />);
    expect(screen.getByRole("progressbar", { name: "Transcoding" })).toBeInTheDocument();
  });
});
