import { describe, expect, it } from "vitest";
import { whatAccountsAreDoing } from "@ValenceScreens/components/AdminArea/components/AccountsPanel/whatAccountsAreDoing";

const open = (accountId: string | null, changes: Record<string, object | boolean> = {}) => ({
  accountId,
  isGuest: false,
  playback: null,
  listening: null,
  bookListening: null,
  reading: null,
  ...changes,
});

describe("whatAccountsAreDoing", () => {
  it("says what each account with a session open is doing", () => {
    const doing = whatAccountsAreDoing([
      open("ann", { playback: {} }),
      open("ben", { listening: {} }),
      open("cat", { bookListening: {} }),
      open("dee", { reading: {} }),
      open("eve"),
    ]);

    expect(Object.fromEntries(doing)).toEqual({
      ann: "watching",
      ben: "listening",
      cat: "listening",
      dee: "reading",
      eve: "online",
    });
  });

  it("counts the busiest of somebody’s sessions, watching first", () => {
    const doing = whatAccountsAreDoing([
      open("ann"),
      open("ann", { reading: {} }),
      open("ann", { playback: {} }),
      open("ann", { listening: {} }),
    ]);

    expect(doing.get("ann")).toBe("watching");
  });

  it("leaves out guests and sessions that belong to nobody", () => {
    const doing = whatAccountsAreDoing([open(null), open("ann", { isGuest: true, playback: {} })]);

    expect(doing.size).toBe(0);
  });
});
