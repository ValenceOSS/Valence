import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SpanPicker } from "@ValenceUI/SpanPicker";

const VALUES = Array.from({ length: 101 }, (_, at) => at % 50);

describe("SpanPicker", () => {
  it("moves the window a tenth of its width with the arrow keys, keeping it inside the strip", async () => {
    const onSpanChange = vi.fn();

    render(
      <SpanPicker
        values={VALUES}
        ceiling={100}
        span={{ start: 70, end: 90 }}
        onSpanChange={onSpanChange}
        label="Span"
      />,
    );

    screen.getByRole("slider").focus();
    await userEvent.keyboard("{ArrowLeft}");
    await userEvent.keyboard("{ArrowRight}");

    expect(onSpanChange.mock.calls).toEqual([[{ start: 68, end: 88 }], [{ start: 72, end: 92 }]]);
  });

  it("names each tick once when there are fewer readings than ticks", () => {
    render(
      <SpanPicker
        values={[1, 2]}
        ceiling={2}
        span={{ start: 0, end: 1 }}
        onSpanChange={vi.fn()}
        tickOf={(at) => `tick ${String(at)}`}
        label="Which part of the week the chart shows"
      />,
    );

    expect(screen.getAllByText("tick 0")).toHaveLength(1);
    expect(screen.getAllByText("tick 1")).toHaveLength(1);
  });
});
