import { describe, expect, it } from "vitest";
import { accountEditorGroups } from "@ValenceScreens/components/AdminArea/components/AccountsPanel/components/AccountEditor/accountEditorGroups";

/**
 * The pages each group lists, by id, for what the administrator may do.
 *
 * @param may - What the administrator may do.
 * @param may.manageAccounts - Whether they may manage accounts.
 * @param may.giveRoles - Whether they may give roles.
 * @returns Each group's page ids, in order.
 */
const pagesFor = (may: { manageAccounts: boolean; giveRoles: boolean }) =>
  accountEditorGroups(may).map((group) => group.items.map((item) => item.value));

describe("accountEditorGroups", () => {
  it("lists every page for an administrator who may manage accounts and give roles", () => {
    expect(pagesFor({ manageAccounts: true, giveRoles: true })).toEqual([
      ["profile"],
      ["profiles", "signIn", "devices"],
      ["libraries", "roles", "streaming"],
    ]);
  });

  it("leaves out the devices for an administrator who may not manage accounts", () => {
    expect(pagesFor({ manageAccounts: false, giveRoles: true })).toEqual([
      ["profile"],
      ["profiles", "signIn"],
      ["libraries", "roles", "streaming"],
    ]);
  });

  it("leaves out the roles for an administrator who may not give them", () => {
    expect(pagesFor({ manageAccounts: true, giveRoles: false })).toEqual([
      ["profile"],
      ["profiles", "signIn", "devices"],
      ["libraries", "streaming"],
    ]);
  });

  it("keeps at least one page in every group for an administrator who may do neither", () => {
    const groups = pagesFor({ manageAccounts: false, giveRoles: false });

    expect(groups).toEqual([["profile"], ["profiles", "signIn"], ["libraries", "streaming"]]);
    expect(groups.every((pages) => pages.length > 0)).toBe(true);
  });
});
