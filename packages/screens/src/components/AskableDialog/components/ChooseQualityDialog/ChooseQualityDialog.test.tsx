import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { ChooseQualityDialog } from "@ValenceScreens/components/AskableDialog/components/ChooseQualityDialog/ChooseQualityDialog";

const CHOICES = [
  { id: "uhd", name: "4K", kind: "video" as const },
  { id: "hd", name: "1080p", kind: "video" as const },
];

const draw = (overrides: { isAsking?: boolean } = {}) => {
  const handlers = { onChoose: vi.fn(), onClose: vi.fn() };

  render(
    <ChooseQualityDialog
      title="Dune"
      choices={CHOICES}
      isOpen
      isAsking={overrides.isAsking ?? false}
      {...handlers}
    />,
  );

  return handlers;
};

describe("ChooseQualityDialog", () => {
  it("holds the qualities while one of them is being sent", () => {
    draw({ isAsking: true });

    expect(screen.getByRole("button", { name: "4K" })).toBeDisabled();
  });
});
