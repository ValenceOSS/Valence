import { lockAsync, OrientationLock } from "expo-screen-orientation";
import { holdThisPhoneUpright } from "@ValenceMobile/platform/holdThisPhoneUpright";
import { turnThisPhoneSideways } from "@ValenceMobile/platform/turnThisPhoneSideways";
import { holdAWindowOf } from "@ValenceMobile/testing/holdAWindowOf";

beforeEach(() => {
  holdAWindowOf(393, 852);
  jest.mocked(lockAsync).mockReset().mockResolvedValue();
});

describe("holdThisPhoneUpright", () => {
  it("keeps the phone the way up somebody is holding it", async () => {
    await holdThisPhoneUpright();

    expect(lockAsync).toHaveBeenLastCalledWith(OrientationLock.PORTRAIT_UP);
  });

  it("leaves a phone sideways while a film has it", async () => {
    const letGo = turnThisPhoneSideways();

    await holdThisPhoneUpright();

    expect(lockAsync).toHaveBeenLastCalledWith(OrientationLock.LANDSCAPE);

    letGo();
  });

  it("carries on where the phone would not be told", async () => {
    jest.mocked(lockAsync).mockRejectedValue(new Error("no"));

    await expect(holdThisPhoneUpright()).resolves.toBeUndefined();
  });
});
