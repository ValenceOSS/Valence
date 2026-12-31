import { describe, expect, it } from "vitest";
import { PERMISSIONS } from "@ValenceContracts/schemas/Permission";
import { describePermission } from "@ValenceClient/admin/describePermission";

describe("describePermission", () => {
  it("never answers with the identifier it was given", () => {
    for (const permission of PERMISSIONS) {
      expect(describePermission(permission)).not.toBe(permission);
    }
  });

  it("names each permission differently, so no two rows of a role read the same", () => {
    const labels = PERMISSIONS.map((permission) => describePermission(permission));

    expect(new Set(labels).size).toBe(labels.length);
  });
});
