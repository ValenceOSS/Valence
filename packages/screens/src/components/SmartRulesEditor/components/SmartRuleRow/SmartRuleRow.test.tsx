import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { blankRule } from "@ValenceClient/smart/blankRule";
import { SmartRuleRow } from "@ValenceScreens/components/SmartRulesEditor/components/SmartRuleRow/SmartRuleRow";
import type { SmartRuleRowProps } from "@ValenceScreens/components/SmartRulesEditor/components/SmartRuleRow/SmartRuleRow.types";

/**
 * A rule row with nothing to say, holding the rule given.
 *
 * @param changes - What differs.
 * @returns The props.
 */
const aRow = (changes: Partial<SmartRuleRowProps>): SmartRuleRowProps => ({
  rule: blankRule("released", "k"),
  kinds: ["released", "runtime"],
  genres: [],
  libraries: [],
  note: null,
  problem: null,
  onChange: vi.fn(),
  onRemove: vi.fn(),
  ...changes,
});

describe("SmartRuleRow", () => {
  it("says each number as it is typed", async () => {
    const onChange = vi.fn();

    render(<SmartRuleRow {...aRow({ onChange })} />);

    await userEvent.type(screen.getByLabelText("From"), "1", { delay: null });

    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ first: "1" }));
  });
});
