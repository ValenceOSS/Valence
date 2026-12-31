import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { RECOMMENDED_QUALITY_SIZES } from "@ValenceContracts/schemas/QualityProfile";
import { QualitySizes } from "@ValenceScreens/components/AdminArea/components/ProfileEditor/components/QualitySizes/QualitySizes";

describe("QualitySizes", () => {
  it("shows the limits of each quality the profile takes, best first", () => {
    render(
      <QualitySizes
        label="Sizes"
        detail="How large."
        qualities={["bluray-1080p", "webdl-1080p", "bluray-720p", "webdl-720p"]}
        sizes={[
          { source: "webdl", resolution: "1080p", minMb: 750, maxMb: null },
          { source: "bluray", resolution: "1080p", minMb: 3024, maxMb: 12_000 },
          { source: "webdl", resolution: "720p", minMb: null, maxMb: 2048 },
        ]}
        onChange={vi.fn()}
      />,
    );

    const rows = screen.getAllByRole("listitem");

    for (const [at, name] of [
      "Blu-ray 1080p",
      "WEB-DL 1080p",
      "Blu-ray 720p",
      "WEB-DL 720p",
    ].entries()) {
      expect(rows[at]).toHaveTextContent(name);
    }

    expect(screen.getByRole("spinbutton", { name: "Smallest for Blu-ray 1080p" })).toHaveValue(
      2.95,
    );
    expect(screen.getByRole("spinbutton", { name: "Largest for Blu-ray 1080p" })).toHaveValue(
      11.72,
    );
    expect(screen.getByRole("spinbutton", { name: "Largest for WEB-DL 1080p" })).toHaveValue(null);
    expect(screen.getByRole("spinbutton", { name: "Largest for WEB-DL 720p" })).toHaveValue(2);
  });

  it("takes a size typed in gigabytes, forgetting a quality with no limits left", async () => {
    const onChange = vi.fn();

    render(
      <QualitySizes
        label="Sizes"
        detail="How large."
        qualities={["webdl-1080p"]}
        sizes={[{ source: "webdl", resolution: "1080p", minMb: 750, maxMb: null }]}
        onChange={onChange}
      />,
    );

    await userEvent.type(screen.getByRole("spinbutton", { name: "Largest for WEB-DL 1080p" }), "8");
    await userEvent.tab();

    expect(onChange).toHaveBeenLastCalledWith([
      { source: "webdl", resolution: "1080p", minMb: 750, maxMb: 8192 },
    ]);

    await userEvent.clear(screen.getByRole("spinbutton", { name: "Smallest for WEB-DL 1080p" }));
    await userEvent.tab();

    expect(onChange).toHaveBeenLastCalledWith([]);
  });

  it("puts back the recommended sizes, and asks for a quality where none is taken", async () => {
    const onChange = vi.fn();

    render(
      <QualitySizes
        label="Sizes"
        detail="How large."
        qualities={[]}
        sizes={[]}
        onChange={onChange}
      />,
    );

    expect(screen.getByText(/Allow a quality to set its size limits/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /recommended sizes/ }));

    expect(onChange).toHaveBeenCalledWith([...RECOMMENDED_QUALITY_SIZES]);
  });

  it("says so on a row where the largest size is no more than the smallest", () => {
    render(
      <QualitySizes
        label="Sizes"
        detail="How large."
        qualities={["webdl-1080p"]}
        sizes={[{ source: "webdl", resolution: "1080p", minMb: 4096, maxMb: 2048 }]}
        onChange={vi.fn()}
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "The largest size must be more than the smallest.",
    );
  });
});
