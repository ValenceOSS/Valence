import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Hardware } from "@ValenceContracts/schemas/Hardware";
import { DriveList } from "@ValenceScreens/components/AdminArea/components/DriveList/DriveList";

const machine = (change: Partial<Hardware> = {}): Hardware => ({
  surroundings: "host",
  processor: null,
  memory: { totalBytes: 0, modules: [], emptySlots: [] },
  drives: [
    {
      name: "nvme0n1",
      model: "Samsung SSD 980",
      kind: "ssd",
      connection: "NVMe",
      totalBytes: 1_000_000_000_000,
    },
    { name: "sda", model: null, kind: "hdd", connection: null, totalBytes: 4_000_000_000_000 },
  ],
  sataPorts: null,
  ...change,
});

describe("DriveList", () => {
  it("names each drive by its model, or by what the system calls it where it has none", () => {
    render(<DriveList hardware={machine()} activity={[]} />);

    expect(screen.getByText("Samsung SSD 980")).toBeInTheDocument();
    expect(screen.getAllByText("sda")).not.toHaveLength(0);
  });

  it("warns that a virtual machine shows what it was given", () => {
    render(<DriveList hardware={machine({ surroundings: "virtualMachine" })} activity={[]} />);

    expect(screen.getByText(/inside a virtual machine/u)).toBeInTheDocument();
  });
});
