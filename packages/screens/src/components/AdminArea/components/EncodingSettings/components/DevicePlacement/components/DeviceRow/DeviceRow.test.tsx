import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { PlacedDevice } from "@ValenceContracts/schemas/TranscodeDevice";
import { DeviceRow } from "@ValenceScreens/components/AdminArea/components/EncodingSettings/components/DevicePlacement/components/DeviceRow/DeviceRow";

const CARD: PlacedDevice = {
  id: "pci:0000:01:00.0",
  name: "NVIDIA GeForce RTX 5080",
  vendor: "nvidia",
  accels: ["nvenc"],
  probed: true,
  encoders: ["h264_nvenc", "hevc_nvenc"],
  capacity: 8,
  streams: 2,
  busyPercent: 41.5,
  isOn: true,
  maxStreams: null,
  position: 0,
};

afterEach(() => {
  vi.useRealTimers();
});

describe("DeviceRow", () => {
  it("says so where its encoders have not been checked yet", () => {
    render(
      <DeviceRow
        device={{ ...CARD, probed: false, encoders: [] }}
        isFirst
        isLast
        onChange={vi.fn()}
        onMove={vi.fn()}
      />,
    );

    expect(screen.getByText("NVENC · Encoders not checked yet")).toBeInTheDocument();
  });

  it("moves down but not up from the top", async () => {
    const onMove = vi.fn();
    const user = userEvent.setup();

    render(<DeviceRow device={CARD} isFirst isLast={false} onChange={vi.fn()} onMove={onMove} />);

    expect(screen.getByRole("button", { name: "Move NVIDIA GeForce RTX 5080 up" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Move NVIDIA GeForce RTX 5080 down" }));

    expect(onMove).toHaveBeenCalledWith(1);
  });

  it("saves the most streams once typing has stopped", () => {
    vi.useFakeTimers();
    const onChange = vi.fn();

    render(<DeviceRow device={CARD} isFirst isLast onChange={onChange} onMove={vi.fn()} />);

    fireEvent.change(
      screen.getByRole("spinbutton", { name: "Most streams on NVIDIA GeForce RTX 5080" }),
      { target: { value: "4" } },
    );

    expect(onChange).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(onChange).toHaveBeenCalledWith({ id: CARD.id, isOn: true, maxStreams: 4 });
  });
});
