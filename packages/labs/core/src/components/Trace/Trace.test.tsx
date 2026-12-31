import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Trace } from "@ValenceLabs/core/components/Trace/Trace";

const steps = [
  { id: "probe", label: "Read the file", status: "done" as const },
  { id: "encode", label: "Encode", status: "failed" as const, detail: "Out of disk space" },
];

describe("Trace", () => {
  it("lists each step with how it went", () => {
    render(<Trace label="Transcode" steps={steps} />);
    expect(screen.getByRole("list", { name: "Transcode" })).toHaveTextContent("Read the file");
    expect(screen.getByText(/Failed/u)).toBeInTheDocument();
  });

  it("opens a step onto its detail", async () => {
    render(<Trace label="Transcode" steps={steps} />);
    await userEvent.click(screen.getByRole("button", { name: /Encode/u }));
    expect(screen.getByText("Out of disk space")).toBeVisible();
  });

  it("says a second line and an aside on a step, and opens it when it is chosen", async () => {
    const onSelect = vi.fn();

    render(
      <Trace
        label="Career"
        look="joined"
        steps={[
          {
            id: "dune",
            label: "Dune",
            status: "done",
            description: "Paul Atreides",
            aside: "2021",
            onSelect,
          },
        ]}
      />,
    );

    expect(screen.getByText("Paul Atreides")).toBeInTheDocument();
    expect(screen.getByText("2021")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /Dune/u }));

    expect(onSelect).toHaveBeenCalled();
  });

  it("shows its first steps until the rest are asked for", async () => {
    const many = Array.from({ length: 8 }, (_, at) => ({
      id: String(at),
      label: `Step ${String(at + 1)}`,
      status: "waiting" as const,
    }));

    render(<Trace label="Career" steps={many} shownAtFirst={6} moreText="Show more" />);

    expect(screen.getAllByRole("listitem")).toHaveLength(6);

    await userEvent.click(screen.getByRole("button", { name: "Show more" }));

    expect(screen.getAllByRole("listitem")).toHaveLength(8);
    expect(screen.queryByRole("button", { name: "Show more" })).not.toBeInTheDocument();
  });
});
