import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Hardware } from "@ValenceContracts/schemas/Hardware";
import { ProcessorInfo } from "@ValenceScreens/components/AdminArea/components/ProcessorInfo/ProcessorInfo";

const machine = (change: Partial<Hardware> = {}): Hardware => ({
  surroundings: "host",
  processor: { model: "Apple M5 Pro", cores: 2, threads: 2, speedMhz: 4608, groups: [] },
  memory: { totalBytes: 0, modules: [], emptySlots: [] },
  drives: [],
  sataPorts: null,
  ...change,
});

describe("ProcessorInfo", () => {
  it("gives the top speed in gigahertz", () => {
    render(<ProcessorInfo hardware={machine()} percents={[]} speedsMhz={[]} />);

    expect(screen.getByText("4.61 GHz")).toBeInTheDocument();
  });

  it("gives the current speed only where the platform reports a moving one", () => {
    const { rerender } = render(
      <ProcessorInfo hardware={machine()} percents={[]} speedsMhz={[]} />,
    );

    expect(screen.queryByText("Current speed")).not.toBeInTheDocument();

    rerender(<ProcessorInfo hardware={machine()} percents={[]} speedsMhz={[2000, 3000]} />);

    expect(screen.getByText("Current speed")).toBeInTheDocument();
    expect(screen.getByText("2.5 GHz")).toBeInTheDocument();
  });

  it("warns that a virtual machine shows what it was given", () => {
    render(
      <ProcessorInfo
        hardware={machine({ surroundings: "virtualMachine", processor: null })}
        percents={[]}
        speedsMhz={[]}
      />,
    );

    expect(screen.getByText(/inside a virtual machine/u)).toBeInTheDocument();
  });
});
