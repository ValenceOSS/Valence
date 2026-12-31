import { render as draw, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PageNotFound } from "@ValenceScreens/components/PageNotFound/PageNotFound";

const render = (ui: ReactNode) =>
  draw(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>);

afterEach(() => {
  vi.restoreAllMocks();
});

describe("PageNotFound", () => {
  it("goes back to where somebody came from", async () => {
    const user = userEvent.setup();
    const back = vi.spyOn(window.history, "back").mockImplementation(() => {});

    render(<PageNotFound />);

    await user.click(await screen.findByRole("button", { name: "Go back" }));

    expect(back).toHaveBeenCalledTimes(1);
  });
});
