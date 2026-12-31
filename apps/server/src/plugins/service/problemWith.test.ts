import { describe, expect, it } from "vitest";
import { problemWith } from "@ValenceServer/plugins/service/problemWith";

const setting = (
  kind: "text" | "secret" | "toggle" | "select" | "number" | "address",
  more: object = {},
) => ({
  id: "a",
  label: "Quality",
  kind,
  ...more,
});

describe("problemWith", () => {
  it("takes each kind only as itself", () => {
    expect(problemWith(setting("toggle"), true)).toBeNull();
    expect(problemWith(setting("toggle"), "yes")?.message).toBe(
      "Quality has the wrong type of value.",
    );
    expect(problemWith(setting("text"), "words")).toBeNull();
    expect(problemWith(setting("secret"), 3)).not.toBeNull();
    expect(problemWith(setting("text"), "x".repeat(4001))?.message).toBe("Quality is too long.");
  });

  it("takes a number only within its limits, and never one that is not finite", () => {
    const limited = setting("number", { min: 1, max: 10 });

    expect(problemWith(limited, 5)).toBeNull();
    expect(problemWith(limited, 0.5)?.message).toBe("Quality is outside the numbers it allows.");
    expect(problemWith(limited, 11)).not.toBeNull();
    expect(problemWith(setting("number"), Number.POSITIVE_INFINITY)).not.toBeNull();
    expect(problemWith(setting("number"), "5")).not.toBeNull();
  });

  it("takes a choice only from its options", () => {
    const choice = setting("select", {
      options: [
        { value: "high", label: "High" },
        { value: "low", label: "Low" },
      ],
    });

    expect(problemWith(choice, "low")).toBeNull();
    expect(problemWith(choice, "medium")?.message).toBe("Quality isn’t one of its choices.");
  });

  it("takes an address only as an http or https address, or nothing at all", () => {
    expect(problemWith(setting("address"), "http://192.168.1.20:5030")).toBeNull();
    expect(problemWith(setting("address"), "https://slskd.lan")).toBeNull();
    expect(problemWith(setting("address"), "")).toBeNull();
    expect(problemWith(setting("address"), "192.168.1.20:5030")?.message).toBe(
      "Quality is not an address. Write one like http://192.168.1.20:5030.",
    );
    expect(problemWith(setting("address"), "ftp://files.lan")).not.toBeNull();
    expect(problemWith(setting("address"), "http://me:secret@slskd.lan")).not.toBeNull();
    expect(problemWith(setting("address"), "http://slskd.lan/?next=1")).not.toBeNull();
    expect(problemWith(setting("address"), 5030)).not.toBeNull();
  });
});
