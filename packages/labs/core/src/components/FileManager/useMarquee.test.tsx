import { useRef, useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useMarquee } from "@ValenceLabs/core/components/FileManager/useMarquee";

const rectAt = (top: number) => ({
  left: 0,
  top,
  right: 100,
  bottom: top + 20,
  width: 100,
  height: 20,
  x: 0,
  y: top,
  toJSON: () => ({}),
});

const Harness = ({ start = [] }: { start?: string[] }) => {
  const body = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<readonly string[]>(start);
  const marquee = useMarquee({ body, selected, onSelect: setSelected, enabled: true });
  return (
    <div
      ref={(el) => {
        body.current = el;
        if (el !== null) {
          el.getBoundingClientRect = () => ({ ...rectAt(0), bottom: 200, height: 200 });
          el.setPointerCapture = () => undefined;
        }
      }}
      data-testid="body"
      onPointerDown={marquee.onPointerDown}
      onPointerMove={marquee.onPointerMove}
      onPointerUp={marquee.onPointerUp}
    >
      {["a", "b", "c"].map((id, index) => (
        <span
          key={id}
          data-entry={id}
          ref={(el) => {
            if (el !== null) el.getBoundingClientRect = () => rectAt(index * 30);
          }}
        />
      ))}
      <output>{selected.join(",")}</output>
      {marquee.box === null ? null : <i data-testid="box" />}
    </div>
  );
};

describe("useMarquee", () => {
  it("selects what a dragged box touches", () => {
    render(<Harness />);
    const body = screen.getByTestId("body");
    fireEvent.pointerDown(body, { button: 0, clientX: 50, clientY: 5, pointerType: "mouse" });
    fireEvent.pointerMove(body, { clientX: 60, clientY: 40 });
    expect(screen.getByTestId("box")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("a,b");
    fireEvent.pointerUp(body);
    expect(screen.queryByTestId("box")).toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent("a,b");
  });

  it("adds to the selection with Shift held, and a press without a drag clears it", () => {
    render(<Harness start={["c"]} />);
    const body = screen.getByTestId("body");
    fireEvent.pointerDown(body, { button: 0, clientX: 50, clientY: 1, shiftKey: true });
    fireEvent.pointerMove(body, { clientX: 60, clientY: 10 });
    fireEvent.pointerUp(body);
    expect(screen.getByRole("status")).toHaveTextContent("c,a");
    fireEvent.pointerDown(body, { button: 0, clientX: 50, clientY: 1 });
    fireEvent.pointerUp(body);
    expect(screen.getByRole("status")).toHaveTextContent("");
  });

  it("leaves a press on an entry alone", () => {
    render(<Harness start={["b"]} />);
    const entry = document.querySelector('[data-entry="a"]');
    if (entry === null) throw new Error("missing entry");
    fireEvent.pointerDown(entry, { button: 0, clientX: 50, clientY: 1 });
    fireEvent.pointerUp(entry);
    expect(screen.getByRole("status")).toHaveTextContent("b");
  });
});
