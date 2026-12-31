import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ScreenTimeStanding } from "@ValenceContracts/schemas/ScreenTime";
import { ScreenTimeLeft } from "@ValenceScreens/components/ScreenTimeLeft/ScreenTimeLeft";

const fetchMock = vi.fn<(input: string, init?: RequestInit) => Promise<Response>>();

const standing = (changes: Partial<ScreenTimeStanding> = {}): ScreenTimeStanding => ({
  state: "counting",
  allowanceSeconds: 3600,
  usedSeconds: 1200,
  leftSeconds: 2400,
  bedtime: null,
  secondsUntilChange: 2400,
  mayAskForMore: true,
  ...changes,
});

const showing = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ScreenTimeLeft />
    </QueryClientProvider>,
  );

beforeEach(() => {
  fetchMock.mockReset().mockResolvedValue(Response.json(standing()));
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("ScreenTimeLeft", () => {
  it("says how many minutes of screen time are left", async () => {
    showing();

    expect(await screen.findByText("40 min of screen time left")).toBeInTheDocument();
  });

  it("says time is up after this while what is playing is let finish", async () => {
    fetchMock.mockResolvedValue(Response.json(standing({ state: "finishing", leftSeconds: 0 })));
    showing();

    expect(await screen.findByText("Screen time is up after this")).toBeInTheDocument();
  });

  it("says nothing for a profile without screen time", async () => {
    fetchMock.mockResolvedValue(
      Response.json(
        standing({
          state: "free",
          allowanceSeconds: null,
          leftSeconds: null,
          secondsUntilChange: null,
        }),
      ),
    );

    const { container } = showing();

    await vi.waitFor(() => {
      expect(fetchMock).toHaveBeenCalled();
    });
    expect(container).toBeEmptyDOMElement();
  });
});
