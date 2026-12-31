import { satisfies, valid } from "semver";
import { API_VERSION_RANGE } from "@ValenceSDK/manifest/API_VERSION_RANGE";

/**
 * Whether the plugin API this server offers is one a plugin says it works with. The range is a
 * version with an optional caret or tilde, read as semver reads it, except that a shorter bare
 * version names a floor, so `1` and `1.2` read as `^1` and `^1.2`, as the manifest page promises.
 *
 * @param range - What the plugin asked for, such as ^1.0.
 * @param version - The API this server offers.
 * @returns Whether they meet.
 */
const satisfiesApiRange = (range: string, version: string): boolean => {
  const isShortBare = /^\d+(\.\d+)?$/u.test(range);

  return (
    API_VERSION_RANGE.test(range) &&
    valid(version) !== null &&
    satisfies(version, isShortBare ? `^${range}` : range)
  );
};

export { satisfiesApiRange };
