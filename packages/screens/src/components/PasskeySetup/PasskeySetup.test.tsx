import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { installPlatform, platformInUse } from "@ValenceClient/platform/installPlatform";
import { PasskeySetup } from "@ValenceScreens/components/PasskeySetup/PasskeySetup";

const registerPasskeyMock = vi.hoisted(() => vi.fn());
const listPasskeysMock = vi.hoisted(() => vi.fn());
const deletePasskeyMock = vi.hoisted(() => vi.fn());
const renamePasskeyMock = vi.hoisted(() => vi.fn());
const describeUnavailabilityMock = vi.hoisted(() => vi.fn());
const isConfirmedMock = vi.hoisted(() => vi.fn());
const confirmItIsYouMock = vi.hoisted(() => vi.fn());

vi.mock("@ValenceClient/session/auth", () => ({
  registerPasskey: registerPasskeyMock,
  listPasskeys: listPasskeysMock,
  deletePasskey: deletePasskeyMock,
  renamePasskey: renamePasskeyMock,
  isThisSessionConfirmed: isConfirmedMock,
  confirmItIsYou: confirmItIsYouMock,
}));

vi.mock("@ValenceScreens/passkeys/isPasskeySupported", () => ({
  isPasskeySupported: () => describeUnavailabilityMock() === null,
  describePasskeyUnavailability: describeUnavailabilityMock,
}));

/**
 * The rename form and the add form share a label, so take the first.
 */
const nameField = () =>
  screen.getAllByLabelText("Passkey name")[0] ?? screen.getByLabelText("Passkey name");

beforeEach(() => {
  registerPasskeyMock.mockReset();
  listPasskeysMock.mockReset();
  deletePasskeyMock.mockReset();
  renamePasskeyMock.mockReset();
  renamePasskeyMock.mockResolvedValue(true);
  describeUnavailabilityMock.mockReset();
  isConfirmedMock.mockReset().mockResolvedValue(true);
  confirmItIsYouMock.mockReset().mockResolvedValue({ kind: "confirmed" });

  registerPasskeyMock.mockResolvedValue({ kind: "registered" });
  listPasskeysMock.mockResolvedValue([]);
  deletePasskeyMock.mockResolvedValue(true);
  describeUnavailabilityMock.mockReturnValue(null);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("PasskeySetup when available", () => {
  it("reports when there are no passkeys yet", async () => {
    render(<PasskeySetup />);

    expect(await screen.findByText("None yet")).toBeInTheDocument();
  });

  it("lists registered passkeys by name", async () => {
    listPasskeysMock.mockResolvedValue([{ id: "pk_1", name: "Laptop" }]);
    render(<PasskeySetup />);

    expect(await screen.findByText("Laptop")).toBeInTheDocument();
  });

  it("falls back to a label for an unnamed passkey", async () => {
    listPasskeysMock.mockResolvedValue([{ id: "pk_1", name: null }]);
    render(<PasskeySetup />);

    expect(await screen.findByText("Unnamed passkey")).toBeInTheDocument();
  });

  it("registers a passkey with the chosen name", async () => {
    const actor = userEvent.setup({ delay: null });
    render(<PasskeySetup />);

    await screen.findByText("None yet");
    await actor.clear(screen.getByLabelText("Passkey name"));
    await actor.type(screen.getByLabelText("Passkey name"), "Work phone");
    await actor.click(screen.getByRole("button", { name: /Add a passkey/ }));

    await waitFor(() => {
      expect(registerPasskeyMock).toHaveBeenCalledWith("Work phone");
    });
  });

  it("uses a default name when the field is cleared", async () => {
    const actor = userEvent.setup({ delay: null });
    render(<PasskeySetup />);

    await screen.findByText("None yet");
    await actor.clear(screen.getByLabelText("Passkey name"));
    await actor.click(screen.getByRole("button", { name: /Add a passkey/ }));

    await waitFor(() => {
      expect(registerPasskeyMock).toHaveBeenCalledWith("This device");
    });
  });

  it("refreshes the list after registering", async () => {
    const actor = userEvent.setup({ delay: null });
    render(<PasskeySetup />);

    await screen.findByText("None yet");
    listPasskeysMock.mockResolvedValue([{ id: "pk_1", name: "Laptop" }]);
    await actor.click(screen.getByRole("button", { name: /Add a passkey/ }));

    expect(await screen.findByText("Laptop")).toBeInTheDocument();
  });

  it("says nothing when the user dismisses the device prompt", async () => {
    registerPasskeyMock.mockResolvedValue({ kind: "cancelled" });
    const actor = userEvent.setup({ delay: null });
    render(<PasskeySetup />);

    await screen.findByText("None yet");
    await actor.click(screen.getByRole("button", { name: /Add a passkey/ }));

    await waitFor(() => {
      expect(registerPasskeyMock).toHaveBeenCalledOnce();
    });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("reports a failure", async () => {
    registerPasskeyMock.mockResolvedValue({ kind: "failed", reason: "The server said no." });
    const actor = userEvent.setup({ delay: null });
    render(<PasskeySetup />);

    await screen.findByText("None yet");
    await actor.click(screen.getByRole("button", { name: /Add a passkey/ }));

    expect(await screen.findByRole("alert")).toHaveTextContent("The server said no.");
  });

  it("renames a passkey", async () => {
    listPasskeysMock.mockResolvedValue([{ id: "pk_1", name: "Laptop" }]);
    const actor = userEvent.setup({ delay: null });
    render(<PasskeySetup />);

    await screen.findByText("Laptop");
    await actor.click(screen.getByRole("button", { name: /Rename/ }));
    await actor.clear(nameField());
    await actor.type(nameField(), "Old laptop");
    await actor.click(screen.getByRole("button", { name: /Save/ }));

    await waitFor(() => {
      expect(renamePasskeyMock).toHaveBeenCalledWith("pk_1", "Old laptop");
    });
  });

  it("refuses to save an empty passkey name", async () => {
    listPasskeysMock.mockResolvedValue([{ id: "pk_1", name: "Laptop" }]);
    const actor = userEvent.setup({ delay: null });
    render(<PasskeySetup />);

    await screen.findByText("Laptop");
    await actor.click(screen.getByRole("button", { name: /Rename/ }));
    await actor.clear(nameField());
    await actor.click(screen.getByRole("button", { name: /Save/ }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Enter a name for the passkey");
    expect(renamePasskeyMock).not.toHaveBeenCalled();
  });

  it("removes a passkey", async () => {
    listPasskeysMock.mockResolvedValue([{ id: "pk_1", name: "Laptop" }]);
    const actor = userEvent.setup({ delay: null });
    render(<PasskeySetup />);

    await screen.findByText("Laptop");
    await actor.click(screen.getByRole("button", { name: "Remove Laptop" }));

    const dialog = await screen.findByRole("alertdialog", { name: "Remove Laptop?" });

    expect(deletePasskeyMock).not.toHaveBeenCalled();

    await actor.click(within(dialog).getByRole("button", { name: "Remove it" }));

    await waitFor(() => {
      expect(deletePasskeyMock).toHaveBeenCalledWith("pk_1");
    });
  });

  it("reports a failed removal", async () => {
    listPasskeysMock.mockResolvedValue([{ id: "pk_1", name: "Laptop" }]);
    deletePasskeyMock.mockResolvedValue(false);
    const actor = userEvent.setup({ delay: null });
    render(<PasskeySetup />);

    await screen.findByText("Laptop");
    await actor.click(screen.getByRole("button", { name: "Remove Laptop" }));
    await actor.click(await screen.findByRole("button", { name: "Remove it" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn’t remove that passkey");
  });

  it("reports a list that could not be loaded", async () => {
    listPasskeysMock.mockRejectedValue(new Error("offline"));
    render(<PasskeySetup />);

    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn’t load your passkeys");
  });
});

describe("PasskeySetup when unavailable", () => {
  it("explains why instead of offering a button that cannot work", async () => {
    describeUnavailabilityMock.mockReturnValue(
      "Passkeys need a secure connection. Open Valence over HTTPS, or on localhost, to add one.",
    );
    render(<PasskeySetup />);

    expect(await screen.findByText(/need a secure connection/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Add a passkey/ })).not.toBeInTheDocument();
  });

  it("still lists passkeys registered from a secure context", async () => {
    describeUnavailabilityMock.mockReturnValue("Passkeys need a secure connection.");
    listPasskeysMock.mockResolvedValue([{ id: "pk_1", name: "Laptop" }]);
    render(<PasskeySetup />);

    expect(await screen.findByText("Laptop")).toBeInTheDocument();
  });
});

describe("PasskeySetup where passkeys are added in the browser", () => {
  it("offers to open the browser instead of adding one here", async () => {
    const addOne = vi.fn();

    installPlatform({
      ...platformInUse(),
      passkeys: () => ({ kind: "through-a-sign-in-page", signIn: vi.fn(), addOne }),
    });
    describeUnavailabilityMock.mockReturnValue("Add passkeys in Valence in your web browser.");
    render(<PasskeySetup />);

    await userEvent.click(await screen.findByRole("button", { name: /Add in your browser/ }));

    expect(addOne).toHaveBeenCalledExactlyOnceWith();
    expect(screen.queryByRole("button", { name: /Add a passkey/ })).not.toBeInTheDocument();
  });
});

describe("PasskeySetup for a session signed in a while ago", () => {
  it("asks for the password before offering to add one", async () => {
    describeUnavailabilityMock.mockReturnValue(null);
    isConfirmedMock.mockResolvedValue(false);
    render(<PasskeySetup />);

    await userEvent.type(await screen.findByLabelText("Password"), "a-long-enough-password", {
      delay: null,
    });

    expect(screen.queryByRole("button", { name: /Add a passkey/ })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Confirm" }));

    expect(confirmItIsYouMock).toHaveBeenCalledWith("a-long-enough-password");
    expect(await screen.findByRole("button", { name: /Add a passkey/ })).toBeInTheDocument();
  });

  it("asks for it where the server turned an add away, rather than showing an error", async () => {
    describeUnavailabilityMock.mockReturnValue(null);
    registerPasskeyMock.mockResolvedValue({ kind: "unconfirmed" });
    render(<PasskeySetup />);

    await userEvent.click(await screen.findByRole("button", { name: /Add a passkey/ }));

    expect(await screen.findByLabelText("Password")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
