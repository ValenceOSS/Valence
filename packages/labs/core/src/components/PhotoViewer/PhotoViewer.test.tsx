import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PhotoViewer } from "@ValenceLabs/core/components/PhotoViewer/PhotoViewer";

const PHOTOS = [
  { id: "a", src: "/a.webp", large: "/a-big.webp", width: 640, height: 427, alt: "Raspberries" },
  { id: "b", src: "/b.webp", width: 427, height: 640, alt: "A lake", tones: ["#335577"] },
  { id: "c", src: "/c.webp", width: 640, height: 640, alt: "A field", placeholder: "data:," },
];

const viewer = (index: number | null, onIndexChange = vi.fn(), onClose = vi.fn()) => (
  <PhotoViewer
    photos={PHOTOS}
    index={index}
    onIndexChange={onIndexChange}
    onClose={onClose}
    details={(photo) => <p>About {photo.alt}</p>}
    actions={(photo) => <span>Share {photo.alt}</span>}
  />
);

const stageOf = (alt: string) =>
  screen.getByRole("img", { name: alt }).parentElement!.parentElement!;

const key = (name: string, extra: KeyboardEventInit = {}) =>
  act(() => {
    window.dispatchEvent(new KeyboardEvent("keydown", { key: name, ...extra }));
  });

describe("PhotoViewer", () => {
  it("shows the chosen photo and moves on to the next", () => {
    const onIndexChange = vi.fn();
    render(
      <PhotoViewer
        photos={PHOTOS}
        index={0}
        onIndexChange={onIndexChange}
        onClose={() => undefined}
      />,
    );
    expect(screen.getByRole("img", { name: "Raspberries" })).toHaveAttribute("src", "/a-big.webp");
    fireEvent.click(screen.getByRole("button", { name: "Next photo" }));
    expect(onIndexChange).toHaveBeenCalledWith(1);
  });

  it("opens the details beside the photo", () => {
    render(
      <PhotoViewer
        photos={PHOTOS}
        index={1}
        onIndexChange={() => undefined}
        onClose={() => undefined}
        details={(photo) => <p>About {photo.alt}</p>}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Details" }));
    expect(screen.getByText("About A lake")).toBeInTheDocument();
  });

  it("closes from its close button", () => {
    const onClose = vi.fn();
    render(
      <PhotoViewer photos={PHOTOS} index={0} onIndexChange={() => undefined} onClose={onClose} />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalled();
  });
  it("moves through the set and zooms from the keyboard", () => {
    const onIndexChange = vi.fn();
    render(viewer(1, onIndexChange));
    key("ArrowRight");
    expect(onIndexChange).toHaveBeenLastCalledWith(2);
    key("ArrowLeft");
    expect(onIndexChange).toHaveBeenLastCalledWith(0);
    key("ArrowLeft", { metaKey: true });
    expect(onIndexChange).toHaveBeenCalledTimes(2);
    key("+");
    expect(screen.getByRole("button", { name: "Zoom out" })).toBeInTheDocument();
    key("=");
    key("-");
    key("0");
    expect(screen.getByRole("button", { name: "Zoom in" })).toBeInTheDocument();
    key("i");
    expect(screen.getByText("About A lake")).toBeInTheDocument();
    key("x");
  });

  it("goes no further than either end of the set", () => {
    const onIndexChange = vi.fn();
    const { rerender } = render(viewer(0, onIndexChange));
    expect(screen.queryByRole("button", { name: "Previous photo" })).not.toBeInTheDocument();
    key("ArrowLeft");
    rerender(viewer(2, onIndexChange));
    expect(screen.queryByRole("button", { name: "Next photo" })).not.toBeInTheDocument();
    key("ArrowRight");
    fireEvent.click(screen.getByRole("button", { name: "Previous photo" }));
    expect(onIndexChange).toHaveBeenCalledExactlyOnceWith(1);
  });

  it("reads the arrows the other way round in a right-to-left page", () => {
    document.documentElement.dir = "rtl";
    const onIndexChange = vi.fn();
    render(viewer(1, onIndexChange));
    key("ArrowRight");
    expect(onIndexChange).toHaveBeenLastCalledWith(0);
    key("ArrowLeft");
    expect(onIndexChange).toHaveBeenLastCalledWith(2);
    document.documentElement.dir = "";
  });

  it("swipes to the next photo and back", () => {
    const onIndexChange = vi.fn();
    render(viewer(1, onIndexChange));
    const stage = stageOf("A lake");
    fireEvent.pointerDown(stage, { pointerId: 1, clientX: 300, clientY: 200 });
    fireEvent.pointerMove(stage, { pointerId: 1, clientX: 120, clientY: 200 });
    fireEvent.pointerUp(stage, { pointerId: 1 });
    expect(onIndexChange).toHaveBeenLastCalledWith(2);
    fireEvent.pointerDown(stage, { pointerId: 2, clientX: 100, clientY: 200 });
    fireEvent.pointerMove(stage, { pointerId: 2, clientX: 280, clientY: 200 });
    fireEvent.pointerCancel(stage, { pointerId: 2 });
    expect(onIndexChange).toHaveBeenLastCalledWith(0);
    fireEvent.pointerMove(stage, { pointerId: 9, clientX: 0, clientY: 0 });
    fireEvent.pointerDown(stage, { pointerId: 3, clientX: 100, clientY: 200 });
    fireEvent.pointerMove(stage, { pointerId: 3, clientX: 110, clientY: 200 });
    fireEvent.pointerUp(stage, { pointerId: 3 });
    expect(onIndexChange).toHaveBeenCalledTimes(2);
  });

  it("pinches, double-presses and wheels to look closer, then pans", () => {
    render(viewer(0));
    const stage = stageOf("Raspberries");
    fireEvent.pointerDown(stage, { pointerId: 1, clientX: 100, clientY: 100 });
    fireEvent.pointerDown(stage, { pointerId: 2, clientX: 200, clientY: 100 });
    fireEvent.pointerMove(stage, { pointerId: 2, clientX: 400, clientY: 100 });
    fireEvent.pointerUp(stage, { pointerId: 2 });
    fireEvent.pointerUp(stage, { pointerId: 1 });
    expect(screen.getByRole("button", { name: "Zoom out" })).toBeInTheDocument();
    fireEvent.pointerDown(stage, { pointerId: 3, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(stage, { pointerId: 3, clientX: 140, clientY: 90 });
    fireEvent.pointerUp(stage, { pointerId: 3 });
    fireEvent.wheel(stage, { deltaX: 10, deltaY: 10 });
    fireEvent.doubleClick(stage, { clientX: 10, clientY: 10 });
    expect(screen.getByRole("button", { name: "Zoom in" })).toBeInTheDocument();
    fireEvent.wheel(stage, { deltaY: 10 });
    fireEvent.doubleClick(stage, { clientX: 10, clientY: 10 });
    expect(screen.getByRole("button", { name: "Zoom out" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Zoom out" }));
    fireEvent.wheel(stage, { deltaY: -200, ctrlKey: true, clientX: 50, clientY: 50 });
    expect(screen.getByRole("button", { name: "Zoom out" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Zoom out" }));
    fireEvent.click(screen.getByRole("button", { name: "Zoom in" }));
    expect(screen.getByRole("button", { name: "Zoom out" })).toBeInTheDocument();
  });

  it("jumps to a photo from the filmstrip and offers its actions", () => {
    const onIndexChange = vi.fn();
    render(viewer(1, onIndexChange));
    expect(screen.getByText("Share A lake")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "A lake" })).toHaveAttribute("aria-current", "true");
    fireEvent.click(screen.getByRole("button", { name: "Raspberries" }));
    expect(onIndexChange).toHaveBeenLastCalledWith(0);
    fireEvent.click(screen.getByRole("button", { name: "A field" }));
    expect(onIndexChange).toHaveBeenLastCalledWith(2);
  });

  it("keeps showing the last photo while it closes", () => {
    const { rerender } = render(viewer(2));
    rerender(viewer(null));
    rerender(viewer(0));
    expect(screen.getByRole("img", { name: "Raspberries" })).toBeInTheDocument();
  });
});
