import { describe, expect, it } from "vitest";
import { aMediaRequest } from "@ValenceClient/testing/aMediaRequest";
import { requestsOfMine } from "@ValenceClient/requests/requestsOfMine";

const ME = { accountId: "someone", profileId: "b1a7e1c0-0000-4000-8000-000000000001" };
const SISTER = "b1a7e1c0-0000-4000-8000-000000000002";

describe("requestsOfMine", () => {
  it("keeps what this profile asked for, split into what is coming and what has arrived", () => {
    const coming = aMediaRequest({ id: "a1", state: "downloading" });
    const here = aMediaRequest({ id: "a2", state: "available" });

    expect(requestsOfMine([coming, here], ME)).toEqual({ coming: [coming], here: [here] });
  });

  it("leaves out what another profile on the account asked for", () => {
    const theirs = aMediaRequest({
      requestedBy: {
        id: "someone",
        name: "Sam",
        askingProfile: { profileId: SISTER, name: "Sister" },
      },
    });

    expect(requestsOfMine([theirs], ME)).toEqual({ coming: [], here: [] });
  });

  it("leaves out what another account asked for, and what the server only watches for", () => {
    expect(
      requestsOfMine(
        [
          aMediaRequest({ requestedBy: { id: "somebody-else", name: "Kim" } }),
          aMediaRequest({ origin: "monitored" }),
        ],
        ME,
      ),
    ).toEqual({ coming: [], here: [] });
  });

  it("has nothing for nobody", () => {
    expect(requestsOfMine([aMediaRequest()], null)).toEqual({ coming: [], here: [] });
  });
});
