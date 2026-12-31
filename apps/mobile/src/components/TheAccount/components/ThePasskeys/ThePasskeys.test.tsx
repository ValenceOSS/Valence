import { act, render, userEvent } from "@testing-library/react-native";
import { Alert } from "react-native";
import { CacheScope } from "@ValenceClient/testing/CacheScope";
import { deletePasskey, listPasskeys, renamePasskey } from "@ValenceClient/session/auth";
import { t } from "@ValenceI18n/t";
import { ThePasskeys } from "@ValenceMobile/components/TheAccount/components/ThePasskeys/ThePasskeys";

jest.mock("@ValenceClient/session/auth", () => ({
  ...jest.requireActual<object>("@ValenceClient/session/auth"),
  listPasskeys: jest.fn(),
  renamePasskey: jest.fn(),
  deletePasskey: jest.fn(),
}));

const MY_PHONE = { id: "k1", name: "My phone", createdAt: "2026-11-01T10:00:00.000Z" };

beforeEach(() => {
  jest.mocked(listPasskeys).mockReset().mockResolvedValue([MY_PHONE]);
  jest.mocked(renamePasskey).mockReset().mockResolvedValue(true);
  jest.mocked(deletePasskey).mockReset().mockResolvedValue(true);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("ThePasskeys", () => {
  it("says there are no passkeys yet, and where to add one", async () => {
    jest.mocked(listPasskeys).mockResolvedValue([]);
    const drawn = await render(<ThePasskeys />, { wrapper: CacheScope });

    expect(
      await drawn.findByText(t("phone.theAccount.theSecurity.noPasskeysYetAddOneFrom")),
    ).toBeTruthy();
  });

  it("names each passkey, and one with no name as a passkey", async () => {
    jest.mocked(listPasskeys).mockResolvedValue([MY_PHONE, { id: "k2", name: null }]);
    const drawn = await render(<ThePasskeys />, { wrapper: CacheScope });

    expect(await drawn.findByText("My phone")).toBeTruthy();
    expect(drawn.getByText(t("phone.theAccount.theSecurity.aPasskey"))).toBeTruthy();
  });

  it("renames a passkey to what was typed", async () => {
    const asking = jest.spyOn(Alert, "prompt").mockImplementation(() => undefined);
    const drawn = await render(<ThePasskeys />, { wrapper: CacheScope });

    await userEvent.press(
      await drawn.findByRole("button", { name: t("common.renameName", { name: "My phone" }) }),
    );
    const told = asking.mock.calls.at(-1)?.[2];

    await act(() => {
      if (typeof told === "function") {
        told("  Work phone  ");
      }
    });

    expect(renamePasskey).toHaveBeenCalledWith("k1", "Work phone");
  });

  it("keeps the name where nothing was typed", async () => {
    const asking = jest.spyOn(Alert, "prompt").mockImplementation(() => undefined);
    const drawn = await render(<ThePasskeys />, { wrapper: CacheScope });

    await userEvent.press(
      await drawn.findByRole("button", { name: t("common.renameName", { name: "My phone" }) }),
    );
    const told = asking.mock.calls.at(-1)?.[2];

    await act(() => {
      if (typeof told === "function") {
        told("   ");
      }
    });

    expect(renamePasskey).not.toHaveBeenCalled();
  });

  it("removes a passkey once asked first", async () => {
    const asking = jest.spyOn(Alert, "alert");
    const drawn = await render(<ThePasskeys />, { wrapper: CacheScope });

    await userEvent.press(
      await drawn.findByRole("button", { name: t("common.forgetName", { name: "My phone" }) }),
    );

    expect(deletePasskey).not.toHaveBeenCalled();

    await act(() => {
      asking.mock.calls
        .at(-1)?.[2]
        ?.find((button) => button.style === "destructive")
        ?.onPress?.();
    });

    expect(deletePasskey).toHaveBeenCalledWith("k1");
  });
});
