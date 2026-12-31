import { describe, expect, it } from "vitest";
import { PermissionSchema } from "@ValenceSDK/manifest/PermissionSchema";

describe("PermissionSchema", () => {
  it("refuses write access to the library, and storage over 50 MB", () => {
    expect(PermissionSchema.safeParse({ kind: "library", access: "write" }).success).toBe(false);
    expect(PermissionSchema.safeParse({ kind: "storage", quotaBytes: 60_000_000 }).success).toBe(
      false,
    );
  });

  it("refuses a network permission with no hosts, or a wildcard", () => {
    expect(PermissionSchema.safeParse({ kind: "network", hosts: [] }).success).toBe(false);
    expect(PermissionSchema.safeParse({ kind: "network", hosts: ["*.example.com"] }).success).toBe(
      false,
    );
  });

  it("lets the hosts files come from be a pattern, which the hosts a plugin reaches may not", () => {
    expect(
      PermissionSchema.safeParse({ kind: "links", hosts: ["*.files.example.com"] }).success,
    ).toBe(true);
    expect(PermissionSchema.safeParse({ kind: "links", hosts: [] }).success).toBe(false);
    expect(PermissionSchema.safeParse({ kind: "links", hosts: ["*.com"] }).success).toBe(false);
  });
});
