import { describe, expect, it } from "vitest";
import { xmlTextOf } from "@ValenceKodi/xmlTextOf";

describe("xmlTextOf", () => {
  it("escapes what would end or open an element", () => {
    expect(xmlTextOf("Films & shows <b>here</b>")).toBe(
      "Films &amp; shows &lt;b&gt;here&lt;/b&gt;",
    );
  });
});
