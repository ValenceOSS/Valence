import { beforeEach, describe, expect, it, vi } from "vitest";
import { failed } from "@ValenceLabs/core/components/Toast/failed";
import { worked } from "@ValenceLabs/core/components/Toast/worked";
import { tellOutcome } from "@ValenceScreens/admin/tellOutcome";

vi.mock("@ValenceLabs/core/components/Toast/failed", () => ({ failed: vi.fn() }));
vi.mock("@ValenceLabs/core/components/Toast/worked", () => ({ worked: vi.fn() }));

beforeEach(() => {
  vi.clearAllMocks();
});

describe("tellOutcome", () => {
  it("says what was done where it worked, and answers that it did", () => {
    expect(tellOutcome("Webhook deleted.", null)).toBe(true);
    expect(worked).toHaveBeenCalledWith("Webhook deleted.");
    expect(failed).not.toHaveBeenCalled();
  });

  it("says why where it did not, and answers that it did not", () => {
    expect(tellOutcome("Webhook deleted.", "That webhook is gone.")).toBe(false);
    expect(failed).toHaveBeenCalledWith("That webhook is gone.");
    expect(worked).not.toHaveBeenCalled();
  });
});
