import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderWithRoutes } from "@ValenceLanding/testing/renderWithRoutes";
import { LandingShell } from "@ValenceLanding/components/LandingShell/LandingShell";

describe("LandingShell", () => {
  it("draws whichever page the address names", { timeout: 20_000 }, async () => {
    await renderWithRoutes(LandingShell, "/changelog");

    expect(
      await screen.findByRole(
        "heading",
        { level: 1, name: "What is new in Valence" },
        { timeout: 15_000 },
      ),
    ).toBeInTheDocument();
  });

  it("draws a release on a page of its own", async () => {
    await renderWithRoutes(LandingShell, "/changelog/the-first-release");

    expect(await screen.findByRole("heading", { name: "The first release" })).toBeInTheDocument();
  });
});
