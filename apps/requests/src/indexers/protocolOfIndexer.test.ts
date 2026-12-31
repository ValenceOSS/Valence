import { describe, expect, it } from "vitest";
import { protocolOfIndexer } from "@ValenceRequests/indexers/protocolOfIndexer";

describe("protocolOfIndexer", () => {
  it("fetches torrents from torrent indexers, NZBs from Newznab and files from book catalogues", () => {
    expect(protocolOfIndexer("torznab")).toBe("torrent");
    expect(protocolOfIndexer("cardigann")).toBe("torrent");
    expect(protocolOfIndexer("newznab")).toBe("usenet");
    expect(protocolOfIndexer("opds")).toBe("direct");
    expect(protocolOfIndexer("annas")).toBe("direct");
  });
});
