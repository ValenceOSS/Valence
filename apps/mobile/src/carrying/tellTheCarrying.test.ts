import { tellTheCarrying } from "@ValenceMobile/carrying/tellTheCarrying";
import type * as TellTheCarrying from "@ValenceMobile/carrying/tellTheCarrying";

afterEach(() => {
  jest.restoreAllMocks();
  delete process.env.EXPO_PUBLIC_TELL_CARRYING;
});

describe("tellTheCarrying", () => {
  it("writes nothing to the log unless the phone was started asking for it", () => {
    const logged = jest.spyOn(console, "log").mockImplementation(() => undefined);

    tellTheCarrying("lifted", { tag: "mark", flight: 1 });

    expect(logged).not.toHaveBeenCalled();
  });

  it("writes each step, with what it was about, where the phone was started asking for it", () => {
    const logged = jest.spyOn(console, "log").mockImplementation(() => undefined);

    process.env.EXPO_PUBLIC_TELL_CARRYING = "1";

    jest.isolateModules(() => {
      jest
        .requireActual<typeof TellTheCarrying>("@ValenceMobile/carrying/tellTheCarrying")
        .tellTheCarrying("lifted", { tag: "mark", flight: 1 });
    });

    expect(logged).toHaveBeenCalledWith(
      "carrying",
      expect.any(Number),
      "lifted",
      '{"tag":"mark","flight":1}',
    );
  });
});
