import { describe, expect, it } from "vitest";
import { versionToBuild } from "@ValenceCore/apple/versionToBuild";

const APPROVED = { version: "1.11.0", state: "READY_FOR_SALE" };

describe("versionToBuild", () => {
  it("gives a build of the code as it is the patch after the highest version Apple holds", () => {
    expect(
      versionToBuild("", [{ version: "1.9.0", state: "READY_FOR_SALE" }, APPROVED], "1.10.0"),
    ).toBe("1.11.1");
  });

  it("counts a version still being prepared as held, so its builds never collide", () => {
    expect(
      versionToBuild(
        "",
        [APPROVED, { version: "1.12.0", state: "PREPARE_FOR_SUBMISSION" }],
        "1.10.0",
      ),
    ).toBe("1.12.1");
  });

  it("counts a TestFlight train as held, so a build goes above every one", () => {
    expect(
      versionToBuild(
        "",
        [
          { version: "1.10.0", state: "READY_FOR_DISTRIBUTION" },
          { version: "1.11.0", state: "TESTFLIGHT_TRAIN" },
          { version: "1.10.1", state: "TESTFLIGHT_TRAIN" },
        ],
        "1.10.0",
      ),
    ).toBe("1.11.1");
  });

  it("reads a version Apple holds with fewer parts, counting each missing part as nought", () => {
    expect(
      versionToBuild(
        "",
        [
          { version: "1.11", state: "READY_FOR_SALE" },
          { version: "1.9.0", state: "READY_FOR_SALE" },
        ],
        "1.10.0",
      ),
    ).toBe("1.11.1");
    expect(() =>
      versionToBuild("1.12.0-release", [{ version: "1.13", state: "READY_FOR_SALE" }], ""),
    ).toThrow(
      "Apple already holds 1.13 (READY_FOR_SALE), so 1.12.0 can take no new builds. Release a higher version.",
    );
  });

  it("leaves out a version named with anything but numbers, which no build can carry", () => {
    expect(
      versionToBuild(
        "",
        [{ version: "39c9b38", state: "PREPARE_FOR_SUBMISSION" }, APPROVED],
        "1.10.0",
      ),
    ).toBe("1.11.1");
    expect(
      versionToBuild("", [{ version: "39c9b38", state: "PREPARE_FOR_SUBMISSION" }], "1.10.0"),
    ).toBe("1.10.0");
  });

  it("builds a release into its own TestFlight train, but refuses one below a higher train", () => {
    expect(
      versionToBuild(
        "1.12.0-release",
        [APPROVED, { version: "1.12.0", state: "TESTFLIGHT_TRAIN" }],
        "",
      ),
    ).toBe("1.12.0");
    expect(() =>
      versionToBuild(
        "1.12.0-release",
        [APPROVED, { version: "1.12.3", state: "TESTFLIGHT_TRAIN" }],
        "",
      ),
    ).toThrow("Apple already holds 1.12.3 (TESTFLIGHT_TRAIN)");
  });

  it("falls back on the version given where Apple holds none yet", () => {
    expect(versionToBuild("", [], "1.10.0")).toBe("1.10.0");
  });

  it("gives a release exactly the version asked for", () => {
    expect(versionToBuild("1.12.0-release", [APPROVED], "1.10.0")).toBe("1.12.0");
  });

  it("builds a release into a version still being prepared or turned down", () => {
    expect(
      versionToBuild("1.12.0-release", [APPROVED, { version: "1.12.0", state: "REJECTED" }], ""),
    ).toBe("1.12.0");
  });

  it("builds a release into a version added to a submission that has not been sent", () => {
    expect(
      versionToBuild(
        "1.12.0-release",
        [APPROVED, { version: "1.12.0", state: "READY_FOR_REVIEW" }],
        "",
      ),
    ).toBe("1.12.0");
    expect(() =>
      versionToBuild(
        "1.12.0-release",
        [APPROVED, { version: "1.12.0", state: "WAITING_FOR_REVIEW" }],
        "",
      ),
    ).toThrow("can take no new builds");
  });

  it("refuses a release Apple has already approved or holds a higher one than", () => {
    expect(() => versionToBuild("1.11.0-release", [APPROVED], "")).toThrow(
      "Apple already holds 1.11.0 (READY_FOR_SALE)",
    );
    expect(() => versionToBuild("1.10.5-release", [APPROVED], "")).toThrow(
      "Release a higher version",
    );
  });

  it("refuses anything that is neither empty nor a release", () => {
    expect(() => versionToBuild("37c8562", [APPROVED], "")).toThrow("such as 1.12.0-release");
    expect(() => versionToBuild("1.12.0", [APPROVED], "")).toThrow("is not a release");
  });
});
