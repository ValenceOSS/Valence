import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { t } from "@ValenceI18n/t";
import { TitlesRow } from "@ValenceScreens/components/HouseholdProfiles/components/ProfileControlsDialog/components/TitlesRow/TitlesRow";

const BLOCKED = t("phone.theAccount.parentalControls.blockedTitles");

describe("TitlesRow", () => {
  it("leaves the count off while the titles are being read", () => {
    render(<TitlesRow title={BLOCKED} count={null} onOpen={vi.fn()} />);

    expect(screen.getByRole("button", { name: BLOCKED })).toBeInTheDocument();
    expect(screen.queryByText(t("common.count.titles", { count: 0 }))).not.toBeInTheDocument();
  });
});
