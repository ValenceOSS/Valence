import { describe, expect, it } from "vitest";
import { PERMISSIONS } from "@ValenceContracts/schemas/Permission";
import { describePermission } from "@ValenceClient/admin/describePermission";
import { describePermissionDetail } from "@ValenceClient/admin/describePermissionDetail";

describe("describePermissionDetail", () => {
  it("says more than the label does", () => {
    for (const permission of PERMISSIONS) {
      expect(describePermissionDetail(permission)).not.toBe(describePermission(permission));
    }
  });
});
