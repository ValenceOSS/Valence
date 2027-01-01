import { describe, expect, it } from "vitest";
import { GIVE_UP_DEFAULTS } from "@ValenceContracts/schemas/GiveUpRules";
import { aScratchDatabase } from "@ValenceRequests/db/aScratchDatabase";
import { createDatabaseGiveUpRuleStore } from "@ValenceRequests/downloads/createDatabaseGiveUpRuleStore";

describe("createDatabaseGiveUpRuleStore", () => {
  it("reads the defaults until somebody changes them", async () => {
    const store = createDatabaseGiveUpRuleStore(await aScratchDatabase());

    expect(await store.read()).toEqual(GIVE_UP_DEFAULTS);
  });

  it("keeps what was changed, including a rule that never gives up", async () => {
    const store = createDatabaseGiveUpRuleStore(await aScratchDatabase());
    const rules = {
      metadataMinutes: null,
      stalledMinutes: 24,
      slowMinutes: 336,
      refusesUnknownFiles: false,
    };

    expect(await store.write(rules)).toEqual(rules);
    expect(await store.read()).toEqual(rules);
  });

  it("writes over the rules rather than keeping a second set", async () => {
    const store = createDatabaseGiveUpRuleStore(await aScratchDatabase());

    await store.write({ ...GIVE_UP_DEFAULTS, stalledMinutes: 1 });
    await store.write({ ...GIVE_UP_DEFAULTS, stalledMinutes: 3 });

    expect((await store.read()).stalledMinutes).toBe(3);
  });
});
