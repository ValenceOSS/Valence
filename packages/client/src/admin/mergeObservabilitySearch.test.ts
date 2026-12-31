import { describe, expect, it } from "vitest";
import { ObservabilitySearchSchema } from "@ValenceClient/admin/ObservabilitySearchSchema";
import { mergeObservabilitySearch } from "@ValenceClient/admin/mergeObservabilitySearch";

describe("mergeObservabilitySearch", () => {
  it("lays a change over what is there", () => {
    expect(mergeObservabilitySearch({ view: "logs", range: "7d" }, { range: "24h" })).toStrictEqual(
      {
        view: "logs",
        range: "24h",
      },
    );
  });

  it("takes off a field the change gives as nothing", () => {
    expect(
      mergeObservabilitySearch({ view: "logs", q: "level:error" }, { q: undefined }),
    ).toStrictEqual({
      view: "logs",
    });
  });

  it("leaves what the change does not mention", () => {
    expect(mergeObservabilitySearch({ rq: "scan" }, { view: "jobs" })).toStrictEqual({
      rq: "scan",
      view: "jobs",
    });
  });
});

describe("ObservabilitySearchSchema", () => {
  it("drops a field it cannot read rather than refusing the address", () => {
    const read = ObservabilitySearchSchema.parse({
      view: "sideways",
      range: "forever",
      from: "x",
      q: "ok",
    });

    expect(read.view).toBeUndefined();
    expect(read.range).toBeUndefined();
    expect(read.from).toBeUndefined();
    expect(read.q).toBe("ok");
  });
});
