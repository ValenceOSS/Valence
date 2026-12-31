import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EmptyLibrary } from "@ValenceScreens/components/LibraryBrowser/components/EmptyLibrary/EmptyLibrary";

describe("EmptyLibrary", () => {
  it("does not tell somebody who mistyped a title to scan anything", () => {
    render(<EmptyLibrary search="hetat" libraryName="Films" hasContentElsewhere />);

    expect(screen.getByText(/Nothing matches “hetat”/)).toBeInTheDocument();
    expect(screen.queryByText(/[Ss]can/)).not.toBeInTheDocument();
  });

  it("names the library that is empty rather than the server", () => {
    render(<EmptyLibrary search="" libraryName="Documentaries" hasContentElsewhere canManage />);

    expect(screen.getByText("Nothing in Documentaries yet")).toBeInTheDocument();
  });

  it("treats a server with nothing anywhere as one that has not been set up", () => {
    render(<EmptyLibrary search="" libraryName="Films" hasContentElsewhere={false} canManage />);

    expect(screen.getByText("Nothing has been scanned yet")).toBeInTheDocument();
    expect(screen.getByText("Scan the library, or add files to its folder.")).toBeInTheDocument();
  });

  it("copes with no library having been chosen yet", () => {
    render(<EmptyLibrary search="" libraryName={null} hasContentElsewhere />);

    expect(screen.getByText("Nothing in this library yet")).toBeInTheDocument();
  });

  it("tells somebody who cannot scan it who can, rather than sending them to a panel they cannot open", () => {
    render(<EmptyLibrary search="" libraryName="Films" hasContentElsewhere={false} />);

    expect(screen.getByText("Ask the server admin to scan it.")).toBeInTheDocument();
  });

  it("gives nothing to press to somebody who could not act on it", () => {
    render(<EmptyLibrary search="" libraryName="Films" hasContentElsewhere={false} />);

    expect(screen.queryByRole("button", { name: "Scan library" })).not.toBeInTheDocument();
  });
});
