import { describe, expect, it } from "vitest";
import { createDatabase } from "@ValenceRequests/db/postgres/createDatabase";

describe("createDatabase", () => {
  it("works in UTC on every connection, whatever zone the database keeps", async () => {
    const { pool } = createDatabase("postgres://nobody:nothing@127.0.0.1:1/nowhere");

    expect(pool.options.options).toBe("-c timezone=UTC");

    await pool.end();
  });
});
