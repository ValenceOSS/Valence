import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { aViewerProfile } from "@ValenceClient/testing/aViewerProfile";
import { ForgetProfileButton } from "@ValenceScreens/components/ForgetProfileButton/ForgetProfileButton";

const removeProfile = vi.hoisted(() => vi.fn<(profileId: string) => Promise<boolean>>());

vi.mock("@ValenceClient/profiles/fetchProfiles", () => ({ removeProfile }));

const notify = vi.hoisted(() => ({ failed: vi.fn() }));

vi.mock("@ValenceLabs/core/components/Toast/failed", () => ({ failed: notify.failed }));

const SAM = aViewerProfile({ id: "p-sam", name: "Sam", isOwner: false });

beforeEach(() => {
  removeProfile.mockReset().mockResolvedValue(true);
  vi.mocked(notify.failed).mockReset();
});

describe("ForgetProfileButton", () => {
  it("takes somebody off the account and says so", async () => {
    const onForgotten = vi.fn();

    render(<ForgetProfileButton profile={SAM} onForgotten={onForgotten} />);
    await userEvent.click(screen.getByRole("button", { name: "Remove Sam" }));

    await waitFor(() => {
      expect(onForgotten).toHaveBeenCalled();
    });
    expect(removeProfile).toHaveBeenCalledWith("p-sam");
  });

  it("is never offered for the owner", () => {
    render(
      <ForgetProfileButton
        profile={aViewerProfile({ name: "Dan", isOwner: true })}
        onForgotten={vi.fn()}
      />,
    );

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("says when somebody could not be taken off, and keeps them", async () => {
    const onForgotten = vi.fn();

    removeProfile.mockResolvedValue(false);
    render(<ForgetProfileButton profile={SAM} onForgotten={onForgotten} />);
    await userEvent.click(screen.getByRole("button", { name: "Remove Sam" }));

    await waitFor(() => {
      expect(notify.failed).toHaveBeenCalled();
    });
    expect(onForgotten).not.toHaveBeenCalled();
  });
});
