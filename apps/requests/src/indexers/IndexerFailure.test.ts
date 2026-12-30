import { verbatimMessage } from "@ValenceI18n/verbatimMessage";
import { describe, expect, it } from "vitest";
import { IndexerFailure } from "./IndexerFailure";

describe("IndexerFailure", () => {
  it("carries the reason as its message", () => {
    const failure = new IndexerFailure(verbatimMessage("The indexer rejected the API key"));

    expect(failure.message).toBe("The indexer rejected the API key");
    expect(failure.name).toBe("IndexerFailure");
    expect(failure).toBeInstanceOf(Error);
  });

  it("carries what kind of problem it is, where it is one there is help for", () => {
    expect(
      new IndexerFailure(
        verbatimMessage("The site’s Cloudflare refuses this address outright"),
        "CloudflareRefusesAddress",
      ).problemCode,
    ).toBe("CloudflareRefusesAddress");
    expect(new IndexerFailure(verbatimMessage("Something else")).problemCode).toBeNull();
  });
});
