import { describe, expect, it } from "vitest";
import { GIVE_UP_DEFAULTS } from "@ValenceContracts/schemas/GiveUpRules";
import { rulesOfClient } from "@ValenceRequests/downloads/rulesOfClient";

describe("rulesOfClient", () => {
  it("follows the defaults where the client says nothing", () => {
    expect(rulesOfClient(GIVE_UP_DEFAULTS, {})).toEqual(GIVE_UP_DEFAULTS);
    expect(rulesOfClient(GIVE_UP_DEFAULTS, undefined)).toEqual(GIVE_UP_DEFAULTS);
  });

  it("takes each rule the client sets, and the default for the rest", () => {
    expect(
      rulesOfClient(GIVE_UP_DEFAULTS, { stalledMinutes: 24, refusesUnknownFiles: false }),
    ).toEqual({ ...GIVE_UP_DEFAULTS, stalledMinutes: 24, refusesUnknownFiles: false });
  });

  it("keeps a wait the client set to never, rather than the default", () => {
    expect(rulesOfClient(GIVE_UP_DEFAULTS, { slowMinutes: null }).slowMinutes).toBeNull();
  });
});
