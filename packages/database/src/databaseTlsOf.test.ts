import { describe, expect, it } from "vitest";
import { databaseTlsOf } from "@ValenceDatabase/databaseTlsOf";

describe("databaseTlsOf", () => {
  it("has no certificate file where none was named", () => {
    expect(databaseTlsOf({ DATABASE_SSL: "require" })).toEqual({ mode: "require", ca: null });
  });
});
