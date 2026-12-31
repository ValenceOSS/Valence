import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LoadChart } from "@ValenceScreens/components/AdminArea/components/OverviewPanel/components/LoadChart/LoadChart";
import type { LoadReading } from "@ValenceScreens/components/AdminArea/components/OverviewPanel/components/LoadChart/LoadChart.types";

const reading = (at: number, cpu: number): LoadReading => ({
  atMs: at,
  systemCpuPercent: cpu,
  loadAverage: 1.5,
  systemMemoryUsedBytes: 4 * 1024 ** 3,
  systemMemoryTotalBytes: 16 * 1024 ** 3,
  cpuCount: 8,
});

const figure = (name: string) => screen.getByText(name).nextElementSibling;

describe("LoadChart", () => {
  it("says the latest, the average and the peak of the range", () => {
    render(<LoadChart readings={[reading(0, 20), reading(1, 80), reading(2, 50)]} range="24h" />);

    expect(figure("Latest")).toHaveTextContent("50%");
    expect(figure("Average")).toHaveTextContent("50%");
    expect(figure("Peak")).toHaveTextContent("80%");
  });

  it("calls the latest reading now while it shows the last minute", () => {
    render(<LoadChart readings={[reading(0, 30)]} range="minute" />);

    expect(figure("Now")).toHaveTextContent("30%");
    expect(screen.queryByText("Latest")).not.toBeInTheDocument();
  });

  it("shows a dash for every figure where nothing has been read", () => {
    render(<LoadChart readings={[]} range="7d" />);

    expect(figure("Peak")).toHaveTextContent("—");
  });

  it("keeps the key to its lines out of sight, for anybody who cannot see the chart", () => {
    render(<LoadChart readings={[reading(0, 20), reading(1, 80)]} range="24h" />);

    expect(screen.getByRole("list")).toHaveClass("sr-only");
    expect(screen.getByText("Graphics")).toBeInTheDocument();
    expect(screen.getByText("Network in")).toBeInTheDocument();
    expect(screen.getByText("Network out")).toBeInTheDocument();
  });
});
