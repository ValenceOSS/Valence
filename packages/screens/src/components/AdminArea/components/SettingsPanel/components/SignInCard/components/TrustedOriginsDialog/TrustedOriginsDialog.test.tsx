import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TrustedOriginsDialog } from "@ValenceScreens/components/AdminArea/components/SettingsPanel/components/SignInCard/components/TrustedOriginsDialog/TrustedOriginsDialog";

const saved = vi.hoisted(() => ({
  saveTrustedOrigins: vi.fn(() => Promise.resolve(true)),
}));

vi.mock("@ValenceClient/admin/fetchAdmin", () => saved);

const HERE = "http://192.168.1.40:8420";

const PUBLIC = "https://valence.example.com";

const props = {
  isOpen: true,
  onClose: () => {},
  onSaved: () => {},
  origins: [HERE],
  configuredOrigins: [],
  browserOrigin: HERE,
};

describe("TrustedOriginsDialog", () => {
  beforeEach(() => {
    saved.saveTrustedOrigins.mockClear();
  });

  it("saves what was added, then says so and closes", async () => {
    const onSaved = vi.fn();
    const onClose = vi.fn();

    render(<TrustedOriginsDialog {...props} onSaved={onSaved} onClose={onClose} />);

    await userEvent.click(screen.getByRole("button", { name: "Add another address" }));
    await userEvent.type(
      screen.getByRole("textbox", { name: "Add another address" }),
      `${PUBLIC}{Enter}`,
      { delay: null },
    );
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(saved.saveTrustedOrigins).toHaveBeenCalledWith([HERE, PUBLIC]);
    await waitFor(() => {
      expect(onSaved).toHaveBeenCalled();
    });
    expect(onClose).toHaveBeenCalled();
  });

  it("stays open and saves nothing more where the server refuses", async () => {
    saved.saveTrustedOrigins.mockResolvedValueOnce(false);
    const onClose = vi.fn();

    render(<TrustedOriginsDialog {...props} onClose={onClose} />);

    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(saved.saveTrustedOrigins).toHaveBeenCalled();
    });
    expect(onClose).not.toHaveBeenCalled();
  });

  it("holds the list still while it saves, so nothing changed meanwhile is lost", async () => {
    saved.saveTrustedOrigins.mockReturnValueOnce(new Promise(() => {}));

    render(<TrustedOriginsDialog {...props} />);

    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(
      screen.getByRole("group", { name: "Trusted origins" }).closest("[inert]"),
    ).not.toBeNull();
  });

  it("warns before the address this browser is on stops being trusted", async () => {
    render(<TrustedOriginsDialog {...props} origins={[HERE, PUBLIC]} />);

    expect(
      screen.queryByText("Signing in from this browser will be refused"),
    ).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: `Remove ${HERE}` }));

    expect(
      await screen.findByText("Signing in from this browser will be refused"),
    ).toBeInTheDocument();
  });

  it("does not warn where the environment still trusts this browser", async () => {
    render(<TrustedOriginsDialog {...props} origins={[PUBLIC]} configuredOrigins={[HERE]} />);

    await userEvent.click(screen.getByRole("button", { name: `Remove ${PUBLIC}` }));

    expect(
      screen.queryByText("Signing in from this browser will be refused"),
    ).not.toBeInTheDocument();
  });

  it("offers this browser’s address where it is not trusted yet", () => {
    render(<TrustedOriginsDialog {...props} origins={[PUBLIC]} />);

    expect(screen.getByRole("button", { name: HERE })).toBeInTheDocument();
  });

  it("will not save an empty list", async () => {
    render(<TrustedOriginsDialog {...props} />);

    await userEvent.click(screen.getByRole("button", { name: `Remove ${HERE}` }));

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
    });
  });

  it("starts again from what is saved each time it opens", async () => {
    const { rerender } = render(<TrustedOriginsDialog {...props} />);

    await userEvent.click(screen.getByRole("button", { name: `Remove ${HERE}` }));
    rerender(<TrustedOriginsDialog {...props} isOpen={false} />);
    rerender(<TrustedOriginsDialog {...props} />);

    expect(await screen.findByRole("button", { name: `Remove ${HERE}` })).toBeInTheDocument();
  });
});
