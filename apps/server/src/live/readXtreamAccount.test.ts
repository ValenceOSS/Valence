import { describe, expect, it } from "vitest";
import { readXtreamAccount } from "@ValenceServer/live/readXtreamAccount";

const LOGIN = { address: "http://line.example.com", username: "u", password: "p" };

const NOW = new Date("2026-12-04T10:00:00Z");

const IN_A_MONTH = Math.floor(NOW.getTime() / 1000) + 30 * 86_400;

const answering =
  (body: object | string, status = 200) =>
  () =>
    Promise.resolve(
      new Response(typeof body === "string" ? body : JSON.stringify(body), { status }),
    );

describe("readXtreamAccount", () => {
  it("reads an active account and the provider’s time zone, with numbers sent as strings", async () => {
    await expect(
      readXtreamAccount(
        LOGIN,
        NOW,
        answering({
          user_info: {
            auth: 1,
            status: "Active",
            exp_date: String(IN_A_MONTH),
            max_connections: "2",
            active_cons: "1",
          },
          server_info: { timezone: "Europe/London" },
        }),
      ),
    ).resolves.toStrictEqual({
      account: {
        status: "active",
        expiresAt: new Date(IN_A_MONTH * 1000).toISOString(),
        maxConnections: 2,
        activeConnections: 1,
      },
      timezone: "Europe/London",
    });
  });

  it("reads an account with no end and no limit", async () => {
    await expect(
      readXtreamAccount(
        LOGIN,
        NOW,
        answering({ user_info: { auth: 1, status: "Active", exp_date: null } }),
      ),
    ).resolves.toStrictEqual({
      account: { status: "active", expiresAt: null, maxConnections: null, activeConnections: null },
      timezone: null,
    });
  });

  it("takes a limit of no streams for no limit, as providers that set none send it", async () => {
    await expect(
      readXtreamAccount(
        LOGIN,
        NOW,
        answering({
          user_info: { auth: 1, status: "Active", exp_date: null, max_connections: "0" },
        }),
      ),
    ).resolves.toStrictEqual({
      account: { status: "active", expiresAt: null, maxConnections: null, activeConnections: null },
      timezone: null,
    });
  });

  it("takes an account whose end has passed for expired, whatever the provider calls it", async () => {
    const read = await readXtreamAccount(
      LOGIN,
      NOW,
      answering({ user_info: { auth: 1, status: "Active", exp_date: 1_700_000_000 } }),
    );

    expect("account" in read && read.account.status).toBe("expired");
  });

  it("reads the provider’s other words for an account", async () => {
    const statusOf = async (status: string) => {
      const read = await readXtreamAccount(
        LOGIN,
        NOW,
        answering({ user_info: { auth: 1, status } }),
      );

      return "account" in read ? read.account.status : null;
    };

    expect(await statusOf("Expired")).toBe("expired");
    expect(await statusOf("Banned")).toBe("disabled");
    expect(await statusOf("Disabled")).toBe("disabled");
    expect(await statusOf("Trial")).toBe("unknown");
  });

  it("says a login was refused, by the body or by the status", async () => {
    await expect(
      readXtreamAccount(LOGIN, NOW, answering({ user_info: { auth: 0 } })),
    ).resolves.toMatchObject({ code: "server.live.theProviderRefusedTheLogin" });
    await expect(readXtreamAccount(LOGIN, NOW, answering("", 401))).resolves.toMatchObject({
      code: "server.live.theProviderRefusedTheLogin",
    });
  });

  it("says the provider could not be reached", async () => {
    await expect(
      readXtreamAccount(LOGIN, NOW, () => Promise.reject(new Error("ECONNREFUSED"))),
    ).resolves.toMatchObject({ code: "server.live.theProviderCouldNotBeReached" });
    await expect(readXtreamAccount(LOGIN, NOW, answering("<html>", 200))).resolves.toMatchObject({
      code: "server.live.theProviderCouldNotBeReached",
    });
  });
});
