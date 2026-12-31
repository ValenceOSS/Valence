import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DownloadProgress } from "@ValenceScreens/components/AdminArea/components/DownloadsPanel/components/DownloadProgress/DownloadProgress";

describe("DownloadProgress", () => {
  it("slides its bar and gives no share while it does not know how large it is", () => {
    render(<DownloadProgress title="Dune" progress={0} isMeasuring />);

    expect(screen.queryByText("0%")).not.toBeInTheDocument();
    expect(screen.getByText("—")).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).not.toHaveAttribute("aria-valuenow");
  });
});
