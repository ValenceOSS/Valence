import { act, fireEvent, render, screen } from "@testing-library/react";
import { InputGroup } from "@ValenceLabs/core/components/InputGroup/InputGroup";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HeldFiles } from "@ValenceLabs/core/testing/HeldFiles";
import { FileInput } from "@ValenceLabs/core/components/FileInput/FileInput";

const poster = new File(["poster"], "poster.png", { type: "image/png" });
const notes = new File(["notes"], "notes.txt", { type: "text/plain" });
const still = new File(["still"], "still.png", { type: "image/png" });

const inputOf = (container: HTMLElement) => {
  const input = container.querySelector("input[type=file]");
  if (!(input instanceof HTMLInputElement)) throw new Error("no file input");
  return input;
};

const drop = async (target: Element, files: File[]) => {
  fireEvent.dragEnter(target);
  fireEvent.dragOver(target, { dataTransfer: {} });
  await act(async () => {
    fireEvent.drop(target, { dataTransfer: { items: [], files } });
    await Promise.resolve();
  });
};

describe("FileInput", () => {
  beforeEach(() => {
    vi.stubGlobal("DataTransfer", HeldFiles);
    const chosen = new WeakMap<HTMLInputElement, FileList>();
    vi.spyOn(HTMLInputElement.prototype, "files", "set").mockImplementation(function keep(
      this: HTMLInputElement,
      files: FileList | null,
    ) {
      if (files !== null) chosen.set(this, files);
    });
    vi.spyOn(HTMLInputElement.prototype, "files", "get").mockImplementation(function held(
      this: HTMLInputElement,
    ) {
      return chosen.get(this) ?? null;
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("takes the files chosen", async () => {
    const onFilesChange = vi.fn();
    const { container } = render(
      <FileInput aria-label="Poster" accept="image/*" onFilesChange={onFilesChange} />,
    );
    const input = container.querySelector("input[type=file]");
    if (!(input instanceof HTMLInputElement)) throw new Error("no file input");
    await userEvent.upload(input, poster);
    expect(onFilesChange).toHaveBeenCalledWith([poster]);
  });

  it("turns away files it does not accept", async () => {
    const onReject = vi.fn();
    const { container } = render(
      <FileInput aria-label="Poster" accept="image/*" onReject={onReject} />,
    );
    const input = container.querySelector("input[type=file]");
    if (!(input instanceof HTMLInputElement)) throw new Error("no file input");
    await userEvent.upload(input, notes, { applyAccept: false });
    expect(onReject).toHaveBeenCalledWith([notes]);
  });

  it("shows how far an upload has got", () => {
    render(<FileInput aria-label="Poster" progress={0.4} uploadingText="Uploading" />);
    expect(screen.getAllByRole("progressbar")[0]).toHaveAttribute("aria-valuenow", "40");
  });
  it("gathers dropped files into a list, without doubles, each one removable", async () => {
    const onFilesChange = vi.fn();
    const { container } = render(
      <FileInput look="drop" multiple accept="image/*" onFilesChange={onFilesChange}>
        Drop posters here
      </FileInput>,
    );
    const area = screen.getByText("Drop posters here").closest("label")!;
    await drop(area, [poster, still]);
    await drop(area, [poster]);
    expect(onFilesChange).toHaveBeenLastCalledWith([poster, still]);
    expect(screen.getByText("still.png")).toBeInTheDocument();
    expect(inputOf(container)).toHaveAttribute("aria-describedby");
    fireEvent.click(screen.getByRole("button", { name: "Remove poster.png" }));
    expect(onFilesChange).toHaveBeenLastCalledWith([still]);
  });

  it("lights up while something is dragged over it, and not once it leaves", () => {
    render(<FileInput look="drop">Drop here</FileInput>);
    const area = screen.getByText("Drop here").closest("label")!;
    fireEvent.dragEnter(area);
    expect(area).toHaveAttribute("data-over");
    fireEvent(
      area,
      new MouseEvent("dragleave", { bubbles: true, relatedTarget: area.firstElementChild }),
    );
    expect(area).toHaveAttribute("data-over");
    fireEvent.dragLeave(area, { relatedTarget: document.body });
    expect(area).not.toHaveAttribute("data-over");
  });

  it("ignores drops while switched off", async () => {
    const onFilesChange = vi.fn();
    render(
      <FileInput look="drop" disabled onFilesChange={onFilesChange}>
        Drop here
      </FileInput>,
    );
    const area = screen.getByText("Drop here").closest("label")!;
    await drop(area, [poster]);
    expect(area).not.toHaveAttribute("data-over");
    expect(onFilesChange).not.toHaveBeenCalled();
  });

  it("shows each file uploading in the list, and the whole upload in the area", () => {
    const { rerender } = render(
      <FileInput
        look="drop"
        multiple
        value={[poster, still]}
        progressOf={(file) => (file === poster ? 0.5 : 1)}
        cancelText="Stop"
      />,
    );
    expect(screen.getByRole("button", { name: "Stop: poster.png" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remove still.png" })).toBeInTheDocument();
    rerender(<FileInput look="drop" progress={0.25} uploadingText="Sending" />);
    expect(screen.getByText(/Sending 25/u)).toBeInTheDocument();
    rerender(<FileInput look="drop" loading uploadingText="Sending" />);
    expect(screen.getByText("Sending…")).toBeInTheDocument();
  });

  it("shows the choice as a field with its size, and clears it", () => {
    const onFilesChange = vi.fn();
    const { container, rerender } = render(
      <FileInput
        look="field"
        aria-label="Poster"
        defaultValue={[poster]}
        onFilesChange={onFilesChange}
      />,
    );
    expect(screen.getByText("poster.png")).toBeInTheDocument();
    expect(screen.getByRole("group")).toHaveTextContent("Browse");
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(onFilesChange).toHaveBeenCalledWith([]);
    expect(screen.getByText("No file chosen")).toBeInTheDocument();
    expect(inputOf(container).value).toBe("");
    rerender(<FileInput look="field" aria-label="Poster" multiple value={[poster, still]} />);
    expect(screen.getByText("2 files")).toBeInTheDocument();
  });

  it("lets a field upload be cancelled, and sits inside an input group", () => {
    const onCancel = vi.fn();
    const { rerender } = render(
      <FileInput
        look="field"
        aria-label="Poster"
        value={[poster]}
        progress={0.6}
        onCancel={onCancel}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Cancel upload" }));
    expect(onCancel).toHaveBeenCalledOnce();
    rerender(
      <InputGroup>
        <FileInput look="field" aria-label="Poster" loading value={[poster]} />
      </InputGroup>,
    );
    expect(screen.queryByText("Browse")).not.toBeInTheDocument();
    rerender(<FileInput look="field" aria-label="Poster" loading />);
    expect(screen.queryByRole("button", { name: "Cancel upload" })).not.toBeInTheDocument();
  });

  it("chooses a folder, and shows a button busy while it loads", () => {
    const { container, rerender } = render(
      <FileInput aria-label="Library" folder>
        Choose a folder
      </FileInput>,
    );
    expect(inputOf(container)).toHaveAttribute("webkitdirectory");
    expect(inputOf(container)).toHaveAttribute("multiple");
    rerender(<FileInput aria-label="Library" loading uploadingText="Reading" />);
    expect(inputOf(container)).toBeDisabled();
    rerender(<FileInput aria-label="Library" progress={0.5} uploadingText="Reading" />);
    expect(screen.getByText("Reading")).toBeInTheDocument();
  });
  it("draws a tile with a badge and its words, taking a file dropped on it", async () => {
    const onFilesChange = vi.fn();
    const { container } = render(
      <FileInput look="tile" aria-label="Picture" accept="image/*" onFilesChange={onFilesChange}>
        Upload image
      </FileInput>,
    );
    const tile = container.querySelector(".v-file-tile");
    if (tile === null) throw new Error("no tile");
    expect(screen.getByText("Upload image")).toBeInTheDocument();
    expect(tile.querySelector(".v-tile-badge")).not.toBeNull();
    await drop(tile, [still]);
    expect(onFilesChange).toHaveBeenLastCalledWith([still]);
  });
});
