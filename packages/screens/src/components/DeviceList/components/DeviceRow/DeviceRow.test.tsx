import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ReadDeviceSchema } from "@ValenceContracts/schemas/SignedInDevice";
import { verbatimMessage } from "@ValenceI18n/verbatimMessage";
import { DeviceRow } from "@ValenceScreens/components/DeviceList/components/DeviceRow/DeviceRow";

const DEVICE = ReadDeviceSchema.parse({
  id: "session-1",
  name: verbatimMessage("Chrome on macOS"),
  address: "10.0.0.2",
  signedInAt: "2026-08-10T09:00:00.000Z",
  lastActiveAt: "2026-08-12T09:00:00.000Z",
  expiresAt: "2026-09-10T00:00:00.000Z",
  isCurrent: false,
});

const NOBODY = null;

describe("DeviceRow", () => {
  it("says a device in use right now is active now", () => {
    render(
      <DeviceRow device={{ ...DEVICE, isActiveNow: true }} onRename={NOBODY} onEnd={NOBODY} />,
    );

    expect(screen.getByText("Active now")).toBeInTheDocument();
    expect(screen.queryByText(/Last active/)).not.toBeInTheDocument();
  });

  it("offers no way to sign out the device it is open on", () => {
    render(
      <DeviceRow device={{ ...DEVICE, isCurrent: true }} onRename={vi.fn()} onEnd={vi.fn()} />,
    );

    expect(screen.queryByRole("button", { name: /Sign out/ })).not.toBeInTheDocument();
  });
});
