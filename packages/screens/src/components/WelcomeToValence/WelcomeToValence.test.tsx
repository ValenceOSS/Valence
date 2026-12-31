import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { WelcomeToValence } from "@ValenceScreens/components/WelcomeToValence/WelcomeToValence";

describe("WelcomeToValence", () => {
  it("waits to be dismissed rather than timing out on somebody still reading", () => {
    const onFinished = vi.fn();

    render(<WelcomeToValence name="Valence" onFinished={onFinished} />);

    expect(screen.getByRole("button", { name: /Start watching/ })).toBeInTheDocument();
    expect(onFinished).not.toHaveBeenCalled();
  });

  it("clears the words before handing over, rather than cutting on the press", async () => {
    const onFinished = vi.fn();

    render(<WelcomeToValence name="Valence" onFinished={onFinished} />);

    await userEvent.click(screen.getByRole("button", { name: /Start watching/ }));

    expect(onFinished).not.toHaveBeenCalled();

    await waitFor(() => {
      expect(onFinished).toHaveBeenCalled();
    });
  });

  it("is announced, since it replaces the screen somebody was working on", () => {
    render(<WelcomeToValence name="Valence" onFinished={vi.fn()} />);

    expect(screen.getByRole("status")).toBeInTheDocument();
  });
});
