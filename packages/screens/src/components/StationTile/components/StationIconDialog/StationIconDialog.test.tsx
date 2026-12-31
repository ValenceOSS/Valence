import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { renderInAnAddress } from "@ValenceScreens/testing/renderInAnAddress";
import { aRadioStation } from "@ValenceScreens/testing/aRadioStation";
import { StationIconDialog } from "@ValenceScreens/components/StationTile/components/StationIconDialog/StationIconDialog";

const giveStationIconAddress = vi.hoisted(() => vi.fn(() => Promise.resolve(true)));
const resetStationIcon = vi.hoisted(() => vi.fn(() => Promise.resolve(true)));
const may = vi.hoisted(() => vi.fn(() => false));

vi.mock("@ValenceClient/radio/fetchRadio", () => ({
  giveStationIconAddress,
  resetStationIcon,
  uploadStationIcon: vi.fn(),
}));
vi.mock("@ValenceClient/session/useWhatIMayDo", () => ({ useWhatIMayDo: () => ({ may }) }));

describe("StationIconDialog", () => {
  it("gives a station an icon from an address, for the profile alone where it is no administrator", async () => {
    const onClose = vi.fn();

    renderInAnAddress(<StationIconDialog station={aRadioStation()} isOpen onClose={onClose} />);

    expect(screen.queryByRole("radiogroup")).not.toBeInTheDocument();

    await userEvent.type(
      screen.getByRole("textbox", { name: "Image address" }),
      "https://example.test/big.png",
    );
    await userEvent.click(screen.getByRole("button", { name: "Save icon" }));

    expect(giveStationIconAddress).toHaveBeenCalledWith(
      aRadioStation().key,
      "https://example.test/big.png",
      "mine",
    );
    await vi.waitFor(() => {
      expect(onClose).toHaveBeenCalled();
    });
  });

  it("puts an icon chosen for everyone back, where an administrator asks", async () => {
    may.mockReturnValue(true);

    renderInAnAddress(
      <StationIconDialog
        station={aRadioStation({ iconScope: "everyone" })}
        isOpen
        onClose={vi.fn()}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Reset to default" }));

    expect(resetStationIcon).toHaveBeenCalledWith(aRadioStation().key, "everyone");
  });
});
