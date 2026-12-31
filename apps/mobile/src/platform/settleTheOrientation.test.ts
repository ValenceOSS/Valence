import { lockAsync, OrientationLock } from "expo-screen-orientation";
import { settleTheOrientation } from "@ValenceMobile/platform/settleTheOrientation";
import { holdAWindowOf } from "@ValenceMobile/testing/holdAWindowOf";

beforeEach(() => {
  holdAWindowOf(393, 852);
  jest.mocked(lockAsync).mockReset().mockResolvedValue();
});

describe("settleTheOrientation", () => {
  it("turns the phone sideways while anything has asked for that", async () => {
    await settleTheOrientation(1);

    expect(lockAsync).toHaveBeenLastCalledWith(OrientationLock.LANDSCAPE);

    await settleTheOrientation(-1);
  });

  it("holds it upright once every ask has been let go", async () => {
    void settleTheOrientation(1);
    void settleTheOrientation(1);
    void settleTheOrientation(-1);
    await settleTheOrientation(-1);

    expect(lockAsync).toHaveBeenLastCalledWith(OrientationLock.PORTRAIT_UP);
  });

  it("turns the phone one way at a time, so the last ask wins", async () => {
    let finishFirst: () => void = () => undefined;

    jest.mocked(lockAsync).mockReturnValueOnce(
      new Promise<void>((resolve) => {
        finishFirst = resolve;
      }),
    );

    const first = settleTheOrientation(1);
    const second = settleTheOrientation(-1);

    await Promise.resolve();

    expect(lockAsync).toHaveBeenCalledTimes(1);

    finishFirst();
    await Promise.all([first, second]);

    expect(lockAsync).toHaveBeenLastCalledWith(OrientationLock.PORTRAIT_UP);
  });

  it("never counts below nobody asking", async () => {
    await settleTheOrientation(-1);
    await settleTheOrientation(1);

    expect(lockAsync).toHaveBeenLastCalledWith(OrientationLock.LANDSCAPE);

    await settleTheOrientation(-1);
  });

  it("lets a screen roomy both ways be held however it comes, even with a film asking", async () => {
    holdAWindowOf(871, 669);

    await settleTheOrientation(1);

    expect(lockAsync).toHaveBeenLastCalledWith(OrientationLock.DEFAULT);

    await settleTheOrientation(-1);
  });

  it("never locks a folding phone, which the system turns with the hand", async () => {
    jest.replaceProperty(
      jest.requireMock<{ initialWindowMetrics: object }>("react-native-safe-area-context"),
      "initialWindowMetrics",
      {
        frame: { height: 678, width: 466, x: 0, y: 0 },
        insets: { bottom: 34, left: 0, right: 84, top: 0 },
      },
    );

    await settleTheOrientation(0);

    expect(lockAsync).toHaveBeenLastCalledWith(OrientationLock.DEFAULT);
  });

  it("carries on where the phone would not be told", async () => {
    jest.mocked(lockAsync).mockRejectedValue(new Error("no"));

    await expect(settleTheOrientation(0)).resolves.toBeUndefined();
  });
});
