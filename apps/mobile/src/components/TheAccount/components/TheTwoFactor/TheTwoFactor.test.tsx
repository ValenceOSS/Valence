import { fireEvent, render, userEvent, waitFor } from "@testing-library/react-native";
import { setStringAsync } from "expo-clipboard";
import { Linking } from "react-native";
import { CacheScope } from "@ValenceClient/testing/CacheScope";
import {
  disableTwoFactor,
  enableTwoFactor,
  fetchSession,
  verifyTotp,
} from "@ValenceClient/session/auth";
import { aSessionUser } from "@ValenceMobile/testing/aSessionUser";
import { t } from "@ValenceI18n/t";
import { TheTwoFactor } from "@ValenceMobile/components/TheAccount/components/TheTwoFactor/TheTwoFactor";

jest.mock("expo-clipboard", () => ({
  setStringAsync: jest.fn(() => Promise.resolve(true)),
  getStringAsync: jest.fn(() => Promise.resolve("")),
  hasStringAsync: jest.fn(() => Promise.resolve(false)),
}));

jest.mock("@ValenceClient/session/auth", () => ({
  ...jest.requireActual<object>("@ValenceClient/session/auth"),
  fetchSession: jest.fn(),
  enableTwoFactor: jest.fn(),
  disableTwoFactor: jest.fn(),
  verifyTotp: jest.fn(),
}));

const ENROLLED = {
  totpURI: "otpauth://totp/Valence:dan?secret=JBSWY3DPEHPK3PXP&issuer=Valence",
  backupCodes: ["aaaa-1111", "bbbb-2222"],
};

type Drawn = Awaited<ReturnType<typeof render>>;

/**
 * Gives the password and goes on.
 *
 * @param drawn - What was drawn.
 */
const giveThePassword = async (drawn: Drawn) => {
  await fireEvent.changeText(await drawn.findByLabelText(t("common.password")), "secret");
  await userEvent.press(drawn.getByRole("button", { name: t("common.continue") }));
};

/**
 * Types a code on the pad, one digit after another.
 *
 * @param drawn - What was drawn.
 * @param code - The code.
 */
const typeTheCode = async (drawn: Drawn, code: string) => {
  for (const digit of code) {
    await userEvent.press(drawn.getByRole("button", { name: digit }));
  }
};

/**
 * Turns it on as far as the code is asked for.
 *
 * @returns What was drawn.
 */
const asFarAsTheCode = async () => {
  const drawn = await render(<TheTwoFactor />, { wrapper: CacheScope });

  await userEvent.press(await drawn.findByRole("button", { name: t("common.setUp") }));
  await giveThePassword(drawn);
  await userEvent.press(await drawn.findByRole("button", { name: t("common.next") }));

  return drawn;
};

beforeEach(() => {
  jest.mocked(fetchSession).mockReset().mockResolvedValue(aSessionUser());
  jest.mocked(enableTwoFactor).mockReset().mockResolvedValue(ENROLLED);
  jest.mocked(disableTwoFactor).mockReset().mockResolvedValue(true);
  jest.mocked(verifyTotp).mockReset().mockResolvedValue(true);
  jest.mocked(setStringAsync).mockClear();
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("TheTwoFactor", () => {
  it("says what it is and offers to set it up", async () => {
    const drawn = await render(<TheTwoFactor />, { wrapper: CacheScope });

    expect(await drawn.findByText(t("common.aCodeFromAnAuthenticatorApp"))).toBeTruthy();
    expect(drawn.getByRole("button", { name: t("common.setUp") })).toBeTruthy();
  });

  it("asks for the password before setting it up, and says when it is wrong", async () => {
    jest.mocked(enableTwoFactor).mockResolvedValue(null);
    const drawn = await render(<TheTwoFactor />, { wrapper: CacheScope });

    await userEvent.press(await drawn.findByRole("button", { name: t("common.setUp") }));

    expect(drawn.getByText(t("common.confirmItIsYouBeforeChanging"))).toBeTruthy();

    await giveThePassword(drawn);

    expect(enableTwoFactor).toHaveBeenCalledWith("secret");
    expect(await drawn.findByText(t("common.thatIsNotYourPassword"))).toBeTruthy();
  });

  it("adds Valence to an authenticator app in one press, with the key to copy", async () => {
    const opening = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
    const drawn = await render(<TheTwoFactor />, { wrapper: CacheScope });

    await userEvent.press(await drawn.findByRole("button", { name: t("common.setUp") }));
    await giveThePassword(drawn);
    await userEvent.press(
      await drawn.findByRole("button", {
        name: t("phone.theAccount.theSecurity.addToPasswords"),
      }),
    );

    expect(opening).toHaveBeenCalledWith(ENROLLED.totpURI);

    await userEvent.press(
      drawn.getByRole("button", { name: t("screens.twoFactorSetup.setupKey") }),
    );

    expect(setStringAsync).toHaveBeenCalledWith("JBSWY3DPEHPK3PXP");
    expect(await drawn.findByText(t("common.copied"))).toBeTruthy();
  });

  it("checks the code once its last digit is in, then shows the backup codes to copy", async () => {
    const drawn = await asFarAsTheCode();

    await typeTheCode(drawn, "123456");

    await waitFor(() => {
      expect(verifyTotp).toHaveBeenCalledWith("123456");
    });
    expect(await drawn.findByText("aaaa-1111")).toBeTruthy();
    expect(drawn.getByText("bbbb-2222")).toBeTruthy();

    await userEvent.press(drawn.getByRole("button", { name: t("common.copyToClipboard") }));

    expect(setStringAsync).toHaveBeenCalledWith("aaaa-1111\nbbbb-2222");

    await userEvent.press(drawn.getByRole("button", { name: t("common.done") }));

    expect(await drawn.findByRole("button", { name: t("common.setUp") })).toBeTruthy();
  });

  it("says a wrong code was wrong, and asks again", async () => {
    jest.mocked(verifyTotp).mockResolvedValue(false);
    const drawn = await asFarAsTheCode();

    await typeTheCode(drawn, "654321");

    expect(
      await drawn.findByText(t("phone.theAccount.theSecurity.thatCodeIsNotRightTry")),
    ).toBeTruthy();
    expect(drawn.queryByText("aaaa-1111")).toBeNull();
  });

  it("goes back to the start when cancelled", async () => {
    const drawn = await render(<TheTwoFactor />, { wrapper: CacheScope });

    await userEvent.press(await drawn.findByRole("button", { name: t("common.setUp") }));
    await userEvent.press(drawn.getByRole("button", { name: t("common.cancel") }));

    expect(await drawn.findByRole("button", { name: t("common.setUp") })).toBeTruthy();
    expect(enableTwoFactor).not.toHaveBeenCalled();
  });

  it("turns it off with the password", async () => {
    jest.mocked(fetchSession).mockResolvedValue(aSessionUser({ twoFactorEnabled: true }));
    const drawn = await render(<TheTwoFactor />, { wrapper: CacheScope });

    expect(await drawn.findByText(t("common.yourAccountAsksForACode"))).toBeTruthy();

    await userEvent.press(drawn.getByRole("button", { name: t("common.turnOff") }));
    await giveThePassword(drawn);

    expect(disableTwoFactor).toHaveBeenCalledWith("secret");
    expect(enableTwoFactor).not.toHaveBeenCalled();
  });

  it("keeps it on, and says so, where the password to turn it off is wrong", async () => {
    jest.mocked(fetchSession).mockResolvedValue(aSessionUser({ twoFactorEnabled: true }));
    jest.mocked(disableTwoFactor).mockResolvedValue(false);
    const drawn = await render(<TheTwoFactor />, { wrapper: CacheScope });

    await userEvent.press(await drawn.findByRole("button", { name: t("common.turnOff") }));
    await giveThePassword(drawn);

    expect(await drawn.findByText(t("common.thatIsNotYourPassword"))).toBeTruthy();
  });
});
