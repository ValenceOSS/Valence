import { render as draw, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SplashProblem } from "@ValenceScreens/components/SplashProblem/SplashProblem";

const render = (ui: ReactNode) =>
  draw(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>);

describe("SplashProblem", () => {
  it("tries again when asked", async () => {
    const onTryAgain = vi.fn();

    render(<SplashProblem title="Stopped" detail="Try again." onTryAgain={onTryAgain} />);
    await userEvent.click(await screen.findByRole("button", { name: "Try again" }));

    expect(onTryAgain).toHaveBeenCalledOnce();
  });
});
