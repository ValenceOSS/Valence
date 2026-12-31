import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CacheScope } from "@ValenceClient/testing/CacheScope";
import { aViewerProfile } from "@ValenceClient/testing/aViewerProfile";
import { ProfileStep } from "@ValenceScreens/components/SetupWizard/components/ProfileStep/ProfileStep";
import type { ViewerProfile } from "@ValenceContracts/schemas/ViewerProfile";

type ProfileList = { profiles: ViewerProfile[]; chosenProfileId: string | null };

const PROFILE = aViewerProfile({ id: "00000000-0000-4000-8000-000000000001", name: "Marques" });

const fetchProfileList = vi.hoisted(() => vi.fn<() => Promise<ProfileList>>());

vi.mock("@ValenceClient/profiles/fetchProfileList", () => ({ fetchProfileList }));

vi.mock("@ValenceScreens/components/IdentityRows/IdentityRows", () => ({
  IdentityRows: () => <p>The name and the face</p>,
}));

vi.mock("@ValenceScreens/components/LanguageRow/LanguageRow", () => ({
  LanguageRow: () => <p>The language</p>,
}));

vi.mock("@ValenceScreens/components/DeviceLookRows/DeviceLookRows", () => ({
  DeviceLookRows: () => <p>How this device looks</p>,
}));

const fetchMock = vi.fn();

/**
 * Draws the step in a cache of its own.
 *
 * @param onContinue - Told to go on.
 * @returns What was rendered.
 */
const renderStep = (onContinue = vi.fn()) =>
  render(<ProfileStep onContinue={onContinue} />, { wrapper: CacheScope });

beforeEach(() => {
  fetchProfileList
    .mockReset()
    .mockResolvedValue({ profiles: [PROFILE], chosenProfileId: PROFILE.id });
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

describe("ProfileStep", () => {
  it("reads the profile before offering to change it", async () => {
    renderStep();

    expect(screen.getByRole("status", { name: "Loading your profile" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Continue" })).toBeDisabled();

    expect(await screen.findByText("The name and the face")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Continue" })).toBeEnabled();
  });

  it("draws the same rows the account offers: name and face, language, and how this device looks", async () => {
    renderStep();

    expect(await screen.findByText("The name and the face")).toBeInTheDocument();
    expect(screen.getByText("The language")).toBeInTheDocument();
    expect(screen.getByText("How this device looks")).toBeInTheDocument();
  });

  it("goes on without saving anything, since every row keeps its own change", async () => {
    const onContinue = vi.fn();

    renderStep(onContinue);

    await screen.findByText("The name and the face");
    await userEvent.click(screen.getByRole("button", { name: "Continue" }));

    expect(onContinue).toHaveBeenCalledOnce();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("goes on where the account has no profile yet", async () => {
    fetchProfileList.mockResolvedValue({ profiles: [], chosenProfileId: null });
    const onContinue = vi.fn();

    renderStep(onContinue);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Continue" })).toBeEnabled();
    });
    await userEvent.click(screen.getByRole("button", { name: "Continue" }));

    expect(onContinue).toHaveBeenCalledOnce();
  });

  it("sets a display name so devtools can identify it", () => {
    expect(ProfileStep.displayName).toBe("ProfileStep");
  });
});
