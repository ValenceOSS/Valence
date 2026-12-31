import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { WelcomeStep } from "@ValenceScreens/components/SetupWizard/components/WelcomeStep/WelcomeStep";

/**
 * The welcome, with the setup code typed so far.
 *
 * @param setupCode - The code.
 * @param problem - Why it was refused, where it was.
 * @returns What it was told.
 */
const welcome = (setupCode = "", problem: string | null = null) => {
  const onBegin = vi.fn();
  const onSetupCodeChange = vi.fn();
  const onLanguageChange = vi.fn();

  render(
    <WelcomeStep
      language="device"
      onLanguageChange={onLanguageChange}
      setupCode={setupCode}
      onSetupCodeChange={onSetupCodeChange}
      problem={problem}
      onBegin={onBegin}
    />,
  );

  return { onBegin, onSetupCodeChange, onLanguageChange };
};

describe("WelcomeStep", () => {
  it("asks which language the server speaks, following each device until one is chosen", async () => {
    const { onLanguageChange } = welcome();

    expect(screen.getByRole("combobox", { name: "Language" })).toHaveTextContent("User defined");

    await userEvent.click(screen.getByRole("combobox", { name: "Language" }));
    await userEvent.click(await screen.findByRole("option", { name: "Deutsch" }));

    expect(onLanguageChange).toHaveBeenCalledWith("de");
  });

  it("opens on setting up Valence", () => {
    welcome();

    expect(screen.getByRole("heading", { name: "Set up Valence" })).toBeInTheDocument();
  });

  it("asks for the setup code, and says that only the latest works", async () => {
    const { onSetupCodeChange } = welcome();

    await userEvent.type(screen.getByLabelText("Setup code"), "K", { delay: null });

    expect(onSetupCodeChange).toHaveBeenCalledWith("K", expect.anything());
    expect(screen.getByText(/only the latest works/)).toBeInTheDocument();
  });

  it("gives the command that shows the code, ready to copy", () => {
    welcome();

    expect(screen.getByLabelText("Show the setup code")).toHaveValue(
      "docker compose exec valence setup-code",
    );
    expect(screen.getByRole("button", { name: "Copy" })).toBeInTheDocument();
  });

  it("asks for the setup code instead of going on without one", async () => {
    const { onBegin } = welcome();

    await userEvent.click(screen.getByRole("button", { name: "Create your account" }));

    expect(screen.getByText("Enter the setup code from Valence’s log.")).toBeInTheDocument();
    expect(onBegin).not.toHaveBeenCalled();
  });

  it("goes on to the account when asked, with a code typed", async () => {
    const { onBegin } = welcome("K7QD-3MXP-9RTA-WZ4H");

    await userEvent.click(screen.getByRole("button", { name: "Create your account" }));

    expect(onBegin).toHaveBeenCalledOnce();
  });

  it("says why a code was refused, under it", () => {
    welcome("WRONG", "That setup code doesn’t match the one in the server’s log.");

    expect(
      screen.getByText("That setup code doesn’t match the one in the server’s log."),
    ).toBeInTheDocument();
  });

  it("offers no way back, being the first step", () => {
    welcome();

    expect(screen.queryByRole("button", { name: "Back" })).not.toBeInTheDocument();
  });
});
