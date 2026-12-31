import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { App } from "@ValenceLabsSite/App";

describe("App", () => {
  it("opens the page in the address", async () => {
    window.location.hash = "#/button";
    render(<App />);
    expect(await screen.findByRole("heading", { name: "API reference" })).toBeInTheDocument();
  });
});
