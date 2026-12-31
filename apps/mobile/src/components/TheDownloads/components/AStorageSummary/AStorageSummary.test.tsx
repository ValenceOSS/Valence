import { act, render, waitFor } from "@testing-library/react-native";
import { formatBytes } from "@ValenceCore/functions/formatBytes";
import { thePhonesDiskSpace } from "@ValenceMobile/platform/thePhonesDiskSpace";
import { t } from "@ValenceI18n/t";
import { AStorageSummary } from "@ValenceMobile/components/TheDownloads/components/AStorageSummary/AStorageSummary";

jest.mock("@ValenceMobile/platform/thePhonesDiskSpace", () => ({ thePhonesDiskSpace: jest.fn() }));

const KEPT = [
  { id: "films", bytes: 2_000_000_000, here: 1 },
  { id: "music", bytes: 500_000_000, here: 2 },
] as const;

beforeEach(() => {
  jest
    .mocked(thePhonesDiskSpace)
    .mockReset()
    .mockResolvedValue({ free: 40_000_000_000, total: 128_000_000_000 });
});

describe("AStorageSummary", () => {
  it("says how much room the downloads take together", async () => {
    const drawn = await render(<AStorageSummary kept={[...KEPT]} />);

    expect(drawn.getByText(formatBytes(2_500_000_000))).toBeTruthy();
    expect(drawn.getByText(t("phone.theDownloads.usedByValence"))).toBeTruthy();
  });

  it("says what the rest of the phone takes, and how much is free, once the phone has said", async () => {
    const drawn = await render(<AStorageSummary kept={[...KEPT]} />);

    expect(
      await drawn.findByText(
        t("phone.theDownloads.restOfThePhone", {
          others: formatBytes(85_500_000_000),
          free: formatBytes(40_000_000_000),
          total: formatBytes(128_000_000_000),
        }),
      ),
    ).toBeTruthy();
  });

  it("says nothing of the rest of the phone where the phone would not say", async () => {
    jest.mocked(thePhonesDiskSpace).mockResolvedValue(null);
    const drawn = await render(<AStorageSummary kept={[...KEPT]} />);

    await act(() => Promise.resolve());

    expect(drawn.queryByText(/free of/u)).toBeNull();
  });

  it("asks the phone again once a download arrives or is taken off, not as each one comes in", async () => {
    const drawn = await render(<AStorageSummary kept={[...KEPT]} />);

    await waitFor(() => {
      expect(thePhonesDiskSpace).toHaveBeenCalledTimes(1);
    });

    await drawn.rerender(
      <AStorageSummary
        kept={[
          { id: "films", bytes: 2_100_000_000, here: 1 },
          { id: "music", bytes: 500_000_000, here: 2 },
        ]}
      />,
    );

    expect(thePhonesDiskSpace).toHaveBeenCalledTimes(1);

    await drawn.rerender(
      <AStorageSummary
        kept={[
          { id: "films", bytes: 4_000_000_000, here: 2 },
          { id: "music", bytes: 500_000_000, here: 2 },
        ]}
      />,
    );

    await waitFor(() => {
      expect(thePhonesDiskSpace).toHaveBeenCalledTimes(2);
    });
  });
});
