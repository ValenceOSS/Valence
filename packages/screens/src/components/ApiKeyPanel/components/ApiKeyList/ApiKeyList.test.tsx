import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { ApiKey } from "@ValenceContracts/schemas/ApiKey";
import { ApiKeyList } from "@ValenceScreens/components/ApiKeyPanel/components/ApiKeyList/ApiKeyList";
import type { ApiKeyListProps } from "@ValenceScreens/components/ApiKeyPanel/components/ApiKeyList/ApiKeyList.types";

const HOME_ASSISTANT: ApiKey = {
  id: "key-1",
  name: "Home Assistant",
  start: "vk_7Qm2",
  enabled: true,
  expiresAt: null,
  lastRequestAt: null,
  requestCount: 0,
  permissions: null,
  rateLimit: { max: 60, everySeconds: 60 },
  createdAt: "2026-01-01T00:00:00.000Z",
};

const BACKUPS: ApiKey = {
  ...HOME_ASSISTANT,
  id: "key-2",
  name: "Backup script",
  start: "vk_c41e",
  enabled: false,
  permissions: ["media.override", "jobs.run", "library.edit"],
  rateLimit: null,
};

const draw = (overrides: Partial<ApiKeyListProps> = {}) => {
  const calls = {
    onNameChange: vi.fn(),
    onCreate: vi.fn(),
    onCopy: vi.fn(),
    onToggle: vi.fn(),
    onAskRevoke: vi.fn(),
  };

  render(
    <ApiKeyList
      keys={[HOME_ASSISTANT, BACKUPS]}
      made={null}
      hasCopied={false}
      name=""
      isMaking={false}
      {...calls}
      {...overrides}
    />,
  );

  return { ...calls, user: userEvent.setup({ delay: null }) };
};

describe("ApiKeyList", () => {
  it("shows the key just made in full, once, and copies it", async () => {
    const { onCopy, user } = draw({ made: { name: "Discord bot", key: "vk_Hn4r8TzQ2mWc07bdLx" } });

    expect(screen.getByText("vk_Hn4r8TzQ2mWc07bdLx")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Copy" }));

    expect(onCopy).toHaveBeenCalledTimes(1);
  });

  it("will not make a key with no name", () => {
    draw();

    expect(screen.getByRole("button", { name: "Create key" })).toBeDisabled();
  });
});
