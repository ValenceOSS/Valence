import { getPermissionsAsync } from "expo-notifications";
import { forgetThisPhone } from "@ValenceClient/notifications/forgetThisPhone";
import { stopWakingThisPhone } from "@ValenceMobile/push/stopWakingThisPhone";
import { NOTIFICATIONS_ALLOWED } from "@ValenceMobile/testing/NOTIFICATIONS_ALLOWED";

const mockForgetSignIn = jest.fn();

jest.mock("expo", () => ({
  requireOptionalNativeModule: () => ({ shareSignIn: jest.fn(), forgetSignIn: mockForgetSignIn }),
}));

jest.mock("@ValenceClient/notifications/forgetThisPhone", () => ({
  forgetThisPhone: jest.fn(() => Promise.resolve(true)),
}));

describe("stopWakingThisPhone", () => {
  it("has the server forget the phone and the extension forget the sign-in", async () => {
    jest.mocked(getPermissionsAsync).mockResolvedValueOnce(NOTIFICATIONS_ALLOWED);

    await stopWakingThisPhone();

    expect(forgetThisPhone).toHaveBeenCalledWith("a".repeat(64));
    expect(mockForgetSignIn).toHaveBeenCalled();
  });

  it("does nothing once it is no longer wanted, for a phone already signed in elsewhere", async () => {
    jest.mocked(getPermissionsAsync).mockResolvedValueOnce(NOTIFICATIONS_ALLOWED);
    jest.mocked(forgetThisPhone).mockClear();
    mockForgetSignIn.mockClear();

    await stopWakingThisPhone(() => false);

    expect(forgetThisPhone).not.toHaveBeenCalled();
    expect(mockForgetSignIn).not.toHaveBeenCalled();
  });

  it("keeps the extension’s sign-in where the phone moved on while the server was being told", async () => {
    jest.mocked(getPermissionsAsync).mockResolvedValueOnce(NOTIFICATIONS_ALLOWED);
    let told: (forgot: boolean) => void = () => undefined;
    jest.mocked(forgetThisPhone).mockReturnValueOnce(
      new Promise((resolve) => {
        told = resolve;
      }),
    );
    mockForgetSignIn.mockClear();
    let isWanted = true;

    const stopping = stopWakingThisPhone(() => isWanted);

    await new Promise((resolve) => {
      setTimeout(resolve, 0);
    });
    isWanted = false;
    told(true);
    await stopping;

    expect(forgetThisPhone).toHaveBeenCalled();
    expect(mockForgetSignIn).not.toHaveBeenCalled();
  });
});
