import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderInAnAddress } from "@ValenceScreens/testing/renderInAnAddress";
import { fetchProfileTitles } from "@ValenceClient/profiles/fetchProfileTitles";
import { aViewerProfile } from "@ValenceClient/testing/aViewerProfile";
import { t } from "@ValenceI18n/t";
import { ProfileTitlesDialog } from "@ValenceScreens/components/HouseholdProfiles/components/ProfileTitlesDialog/ProfileTitlesDialog";
import type { ProfileTitlesDialogProps } from "@ValenceScreens/components/HouseholdProfiles/components/ProfileTitlesDialog/ProfileTitlesDialog.types";

vi.mock("@ValenceClient/profiles/fetchProfileTitles", () => ({ fetchProfileTitles: vi.fn() }));

const held = vi.mocked(fetchProfileTitles);

const KID = aViewerProfile({
  id: "00000000-0000-4000-8000-000000000003",
  name: "Kid",
  isOwner: false,
});

const draw = (change: Partial<ProfileTitlesDialogProps> = {}) => {
  const onClose = vi.fn();

  renderInAnAddress(
    <ProfileTitlesDialog profile={KID} effect="deny" onClose={onClose} {...change} />,
  );

  return { onClose, actor: userEvent.setup() };
};

beforeEach(() => {
  held.mockReset().mockResolvedValue([]);
});

describe("ProfileTitlesDialog", () => {
  it("holds what the profile is blocked from, and says so", async () => {
    draw({ effect: "deny" });

    const dialog = await screen.findByRole("dialog", {
      name: t("phone.theAccount.parentalControls.blockedTitles"),
    });

    expect(
      within(dialog).getByRole("heading", {
        name: t("phone.theAccount.parentalControls.blockedTitles"),
      }),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(
        t("screens.householdProfiles.nameCannotWatchThese", { name: "Kid" }),
      ),
    ).toBeInTheDocument();
    expect(
      await within(dialog).findByText(
        t("phone.theAccount.parentalControls.nothingIsBlockedForName", { name: "Kid" }),
      ),
    ).toBeInTheDocument();
  });

  it("holds what the profile is allowed past its age limits, and says so", async () => {
    draw({ effect: "allow" });

    const dialog = await screen.findByRole("dialog", {
      name: t("phone.theAccount.parentalControls.allowedTitles"),
    });

    expect(
      within(dialog).getByRole("heading", {
        name: t("phone.theAccount.parentalControls.allowedTitles"),
      }),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(t("screens.householdProfiles.nameCanWatchThese", { name: "Kid" })),
    ).toBeInTheDocument();
    expect(
      await within(dialog).findByText(
        t("phone.theAccount.parentalControls.nothingIsAllowedForName", { name: "Kid" }),
      ),
    ).toBeInTheDocument();
  });
});
