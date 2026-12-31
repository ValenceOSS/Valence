import { verbatimMessage } from "@ValenceI18n/verbatimMessage";
import { describe, expect, it } from "vitest";
import { ArrAppFailure } from "@ValenceRequests/arrApps/ArrAppFailure";

describe("ArrAppFailure", () => {
  it("carries the reason as its message, and the kind of problem where there is one", () => {
    const failure = new ArrAppFailure(
      verbatimMessage("Radarr refused the key"),
      "ArrAppKeyRefused",
    );

    expect(failure.message).toBe("Radarr refused the key");
    expect(failure.name).toBe("ArrAppFailure");
    expect(failure.problemCode).toBe("ArrAppKeyRefused");
    expect(new ArrAppFailure(verbatimMessage("Something else")).problemCode).toBeNull();
    expect(new ArrAppFailure(verbatimMessage("Something else")).status).toBeNull();
    expect(new ArrAppFailure(verbatimMessage("Gone"), null, 404).status).toBe(404);
  });
});
