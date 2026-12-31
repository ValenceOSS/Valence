import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FILE_MANAGER_LABELS } from "@ValenceLabs/core/components/FileManager/FILE_MANAGER_LABELS";
import { FileInspector } from "@ValenceLabs/core/components/FileManager/components/FileInspector/FileInspector";

const heat = { id: "h", name: "Heat.mkv", kind: "video" as const, size: "4 GB" };
const films = { id: "/films", name: "Films", kind: "folder" as const, changed: "2 Dec 2026" };

describe("FileInspector", () => {
  it("tells about the open folder when nothing is selected", () => {
    render(<FileInspector chosen={[]} here={films} count={3} labels={FILE_MANAGER_LABELS} />);
    expect(screen.getByText("Films")).toBeInTheDocument();
    expect(screen.getByText("3 items")).toBeInTheDocument();
    expect(screen.getByText("2 Dec 2026")).toBeInTheDocument();
  });

  it("tells the size of the one thing selected", () => {
    render(<FileInspector chosen={[heat]} here={films} count={3} labels={FILE_MANAGER_LABELS} />);
    expect(screen.getByText("Heat.mkv")).toBeInTheDocument();
    expect(screen.getByText("4 GB")).toBeInTheDocument();
    expect(screen.queryByText("3 items")).toBeNull();
  });

  it("counts several and shows the caller’s details instead", () => {
    render(
      <FileInspector
        chosen={[heat, { ...heat, id: "r" }]}
        here={films}
        count={3}
        labels={FILE_MANAGER_LABELS}
      >
        <p>Custom</p>
      </FileInspector>,
    );
    expect(screen.getByText("2 items selected")).toBeInTheDocument();
    expect(screen.getByText("Custom")).toBeInTheDocument();
  });
});
