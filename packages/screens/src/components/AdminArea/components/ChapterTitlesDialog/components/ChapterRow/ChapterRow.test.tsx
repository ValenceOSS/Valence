import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ChapterRow } from "@ValenceScreens/components/AdminArea/components/ChapterTitlesDialog/components/ChapterRow/ChapterRow";
import type { ChapterRowProps } from "@ValenceScreens/components/AdminArea/components/ChapterTitlesDialog/components/ChapterRow/ChapterRow.types";

const draw = (props: Partial<ChapterRowProps> = {}) => {
  const onChange = vi.fn();
  const onPlay = vi.fn();

  render(
    <ol>
      <ChapterRow
        chapter={{ key: "1", title: "Dusk", clock: "1:00", startSeconds: 60 }}
        number={2}
        isWrong={false}
        isNew={false}
        isPlaying={false}
        isDisabled={false}
        onChange={onChange}
        onPlay={onPlay}
        onAddAfter={vi.fn()}
        onRemove={vi.fn()}
        {...props}
      />
    </ol>,
  );

  return { onChange, onPlay };
};

describe("ChapterRow", () => {
  it("reads a time as it is typed", async () => {
    const { onChange } = draw();

    await userEvent.type(screen.getByLabelText("Start of chapter 2"), "5");

    expect(onChange).toHaveBeenCalledWith({ clock: "1:005", startSeconds: null });
  });

  it("plays from the chapter, and keeps the first at the start", async () => {
    const { onPlay } = draw({ number: 1 });

    await userEvent.click(screen.getByRole("button", { name: "Play from chapter 1" }));

    expect(onPlay).toHaveBeenCalled();
    expect(screen.getByLabelText("Start of chapter 1")).toBeDisabled();
  });

  it("says what a time should be where it does not fit, and does not play it", () => {
    draw({ isWrong: true });

    expect(screen.getByText(/Type a time such as/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Play from chapter 2" })).toBeDisabled();
  });
});
