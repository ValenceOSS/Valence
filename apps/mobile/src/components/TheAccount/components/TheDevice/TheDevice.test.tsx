import { verbatimMessage } from "@ValenceI18n/verbatimMessage";
import { t } from "@ValenceI18n/t";
import { ReadDeviceSchema } from "@ValenceContracts/schemas/SignedInDevice";
import { act, fireEvent, render, userEvent, waitFor } from "@testing-library/react-native";
import { CacheScope } from "@ValenceClient/testing/CacheScope";
import { Alert } from "react-native";
import { endDevice, fetchDevices, renameDevice } from "@ValenceClient/account/fetchDevices";
import { fetchMyPermissions } from "@ValenceClient/session/fetchMyPermissions";
import { TheDevice } from "@ValenceMobile/components/TheAccount/components/TheDevice/TheDevice";

jest.mock("@ValenceClient/account/fetchDevices");
jest.mock("@ValenceClient/session/fetchMyPermissions");

const aDevice = (id: string, name: string, isCurrent: boolean, more: object = {}) =>
  ReadDeviceSchema.parse({
    id,
    name: verbatimMessage(name),
    address: null,
    signedInAt: "2026-09-20T10:00:00.000Z",
    expiresAt: "2026-10-20T10:00:00.000Z",
    isCurrent,
    ...more,
  });

const SIGN_OUT = t("common.signItOut");

/**
 * Agrees to sign the device out where the phone asks first.
 *
 * @param asking - The spy on the phone's alerts.
 */
const agreeToSignItOut = async (asking: jest.SpiedFunction<typeof Alert.alert>) => {
  await act(() => {
    asking.mock.calls
      .at(-1)?.[2]
      ?.find((button) => button.style === "destructive")
      ?.onPress?.();
  });
};

beforeEach(() => {
  jest.mocked(fetchMyPermissions).mockResolvedValue({ permissions: [], isAdministrator: false });
  jest
    .mocked(fetchDevices)
    .mockResolvedValue([
      aDevice("here", "This iPhone", true),
      aDevice("tv", "Living room", false, { address: "203.0.113.4", isActiveNow: true }),
    ]);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("TheDevice", () => {
  it("says when the device was last used and where from", async () => {
    const drawn = await render(<TheDevice deviceId="tv" onGone={jest.fn()} />, {
      wrapper: CacheScope,
    });

    expect(await drawn.findByText(t("screens.adminArea.overviewPanel.activeNow"))).toBeTruthy();
    expect(drawn.getByText("203.0.113.4")).toBeTruthy();
  });

  it("says it could not read the device where it is not among them", async () => {
    const drawn = await render(<TheDevice deviceId="gone" onGone={jest.fn()} />, {
      wrapper: CacheScope,
    });

    expect(await drawn.findByText(t("common.thoseCouldNotBeRead"))).toBeTruthy();
  });

  it("gives the device a name of the owner’s own", async () => {
    jest.mocked(renameDevice).mockResolvedValue(true);
    const drawn = await render(<TheDevice deviceId="tv" onGone={jest.fn()} />, {
      wrapper: CacheScope,
    });

    await fireEvent.changeText(await drawn.findByLabelText(t("common.name")), " Lounge ");
    await userEvent.press(drawn.getByRole("button", { name: t("common.save") }));

    expect(renameDevice).toHaveBeenCalledWith("tv", "Lounge");
  });

  it("says so where the device could not be renamed", async () => {
    jest.mocked(renameDevice).mockResolvedValue(false);
    const drawn = await render(<TheDevice deviceId="tv" onGone={jest.fn()} />, {
      wrapper: CacheScope,
    });

    await fireEvent.changeText(await drawn.findByLabelText(t("common.name")), "Lounge");
    await userEvent.press(drawn.getByRole("button", { name: t("common.save") }));

    expect(
      await drawn.findByText(t("screens.accountArea.deviceList.thatDeviceCouldNotBeRenamed")),
    ).toBeTruthy();
  });

  it("signs the device out once asked, and goes back to the devices", async () => {
    jest.mocked(endDevice).mockResolvedValue(true);
    const onGone = jest.fn();
    const asking = jest.spyOn(Alert, "alert");
    const drawn = await render(<TheDevice deviceId="tv" onGone={onGone} />, {
      wrapper: CacheScope,
    });

    await userEvent.press(await drawn.findByRole("button", { name: SIGN_OUT }));
    await agreeToSignItOut(asking);

    expect(endDevice).toHaveBeenCalledWith("tv");
    await waitFor(() => {
      expect(onGone).toHaveBeenCalled();
    });
    expect(drawn.queryByText(t("error.common.thatCouldNotBeDone"))).toBeNull();
  });

  it("stays, and says so, where the device could not be signed out", async () => {
    jest.mocked(endDevice).mockResolvedValue(false);
    const onGone = jest.fn();
    const asking = jest.spyOn(Alert, "alert");
    const drawn = await render(<TheDevice deviceId="tv" onGone={onGone} />, {
      wrapper: CacheScope,
    });

    await userEvent.press(await drawn.findByRole("button", { name: SIGN_OUT }));
    await agreeToSignItOut(asking);

    expect(await drawn.findByText(t("error.common.thatCouldNotBeDone"))).toBeTruthy();
    expect(onGone).not.toHaveBeenCalled();
  });

  it("offers no signing out of this phone", async () => {
    const drawn = await render(<TheDevice deviceId="here" onGone={jest.fn()} />, {
      wrapper: CacheScope,
    });

    expect(await drawn.findByLabelText(t("common.name"))).toBeTruthy();
    expect(drawn.queryByRole("button", { name: SIGN_OUT })).toBeNull();
  });

  it("neither renames nor signs out a device of a shared demo account", async () => {
    jest
      .mocked(fetchMyPermissions)
      .mockResolvedValue({ permissions: [], isAdministrator: false, isDemo: true });
    const drawn = await render(<TheDevice deviceId="tv" onGone={jest.fn()} />, {
      wrapper: CacheScope,
    });

    expect(await drawn.findByText("203.0.113.4")).toBeTruthy();
    await act(() => Promise.resolve());

    expect(drawn.queryByLabelText(t("common.name"))).toBeNull();
    expect(drawn.queryByRole("button", { name: SIGN_OUT })).toBeNull();
  });
});
