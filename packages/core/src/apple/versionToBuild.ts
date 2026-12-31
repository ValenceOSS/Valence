import { coerce, compare } from "semver";
import type { HeldVersion } from "@ValenceCore/apple/HeldVersion";

const RELEASE = /^(\d+\.\d+\.\d+)-release$/u;

const PLAIN_VERSION = /^\d+(\.\d+){0,2}$/u;

/**
 * Orders two dotted version numbers Apple holds, such as 1.9 and 1.10.0, counting a missing part as nought.
 *
 * @param one - A version.
 * @param other - Another.
 * @returns Below nought where the first comes before the other, above where after, nought where equal.
 */
const compareHeld = (one: string, other: string): number =>
  compare(coerce(one) ?? "0.0.0", coerce(other) ?? "0.0.0");

const STILL_TAKING_BUILDS: ReadonlySet<string> = new Set([
  "TESTFLIGHT_TRAIN",
  "PREPARE_FOR_SUBMISSION",
  "READY_FOR_REVIEW",
  "DEVELOPER_REJECTED",
  "REJECTED",
  "METADATA_REJECTED",
  "INVALID_BINARY",
]);

/**
 * Chooses the version an Apple build is given: exactly the one asked for where it is a release, such
 * as `1.12.0-release`, and otherwise the patch after the highest version Apple already holds, in the
 * App Store or as a TestFlight train, which Apple always takes new builds for. A version Apple holds
 * under a name that is not plain numbers, which no build can carry, is left out.
 *
 * @param asked - What the build was asked to be: a release, or nothing for a build of the code as it is.
 * @param everyHeld - The versions Apple holds for the app on this platform.
 * @param fallback - The version to use where Apple holds none yet.
 * @returns The version.
 * @throws Where what was asked for is not a release, or Apple can take no new builds of it.
 */
const versionToBuild = (
  asked: string,
  everyHeld: readonly HeldVersion[],
  fallback: string,
): string => {
  const held = everyHeld.filter((one) => PLAIN_VERSION.test(one.version));

  if (asked === "") {
    const highest = held.reduce<string | null>(
      (top, one) => (top === null || compareHeld(one.version, top) > 0 ? one.version : top),
      null,
    );

    if (highest === null) {
      return fallback;
    }

    const [major = 0, minor = 0, patch = 0] = highest.split(".").map(Number);

    return `${String(major)}.${String(minor)}.${String(patch + 1)}`;
  }

  const version = RELEASE.exec(asked)?.[1];

  if (version === undefined) {
    throw new Error(
      `"${asked}" is not a release. Ask for one as its version and -release, such as 1.12.0-release, or leave it empty.`,
    );
  }

  const closed = held.find((one) => {
    const order = compareHeld(one.version, version);

    return order > 0 || (order === 0 && !STILL_TAKING_BUILDS.has(one.state));
  });

  if (closed !== undefined) {
    throw new Error(
      `Apple already holds ${closed.version} (${closed.state}), so ${version} can take no new builds. Release a higher version.`,
    );
  }

  return version;
};

export { versionToBuild };
