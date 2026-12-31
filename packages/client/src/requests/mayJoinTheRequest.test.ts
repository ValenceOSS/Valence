import { describe, expect, it } from "vitest";
import { mayJoinTheRequest } from "@ValenceClient/requests/mayJoinTheRequest";
import type { CatalogueStanding } from "@ValenceContracts/schemas/CatalogueTitle";

const IN_THE_LIBRARY: CatalogueStanding = {
  status: "library",
  mediaId: "m1",
  requestId: "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
  requestState: "awaitingApproval",
  askedBy: [{ id: "p", name: "Priya" }],
};

describe("mayJoinTheRequest", () => {
  it("offers somebody else’s request for a title already in the library", () => {
    expect(mayJoinTheRequest(IN_THE_LIBRARY, { accountId: "s", profileId: null })).toBe(true);
  });

  it("does not offer your own, a declined one, one to nobody, or none at all", () => {
    const me = { accountId: "s", profileId: null };

    expect(mayJoinTheRequest(IN_THE_LIBRARY, { accountId: "p", profileId: null })).toBe(false);
    expect(mayJoinTheRequest({ ...IN_THE_LIBRARY, requestState: "refused" }, me)).toBe(false);
    expect(mayJoinTheRequest(IN_THE_LIBRARY, null)).toBe(false);
    expect(mayJoinTheRequest({ ...IN_THE_LIBRARY, askedBy: undefined }, me)).toBe(false);
    expect(mayJoinTheRequest({ ...IN_THE_LIBRARY, requestId: null }, me)).toBe(false);
  });
});
