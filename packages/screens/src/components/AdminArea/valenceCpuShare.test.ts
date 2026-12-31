import { describe, expect, it } from "vitest";
import type { Monitor } from "@ValenceClient/admin/fetchAdmin";
import { valenceCpuShare } from "@ValenceScreens/components/AdminArea/valenceCpuShare";

const resources = (overrides: Partial<Monitor["resources"]> = {}): Monitor["resources"] => ({
  atMs: 0,
  systemCpuPercent: 0,
  systemMemoryUsedBytes: 0,
  systemMemoryTotalBytes: 0,
  cpuCount: 4,
  cpuPercents: [],
  cpuSpeedsMhz: [],
  serviceCpuPercent: 0,
  serviceMemoryBytes: 0,
  children: [],
  deploymentMemory: null,
  apiMemoryBytes: null,
  requestsMemoryBytes: null,
  deploymentCpuPercent: null,
  apiCpuPercent: null,
  requestsCpuPercent: null,
  loadAverage: 0,
  disks: [],
  drives: [],
  graphics: null,
  network: null,
  streamedBytesPerSecond: null,
  graphicsNotes: [],
  artefacts: null,
  ...overrides,
});

const conversion = (cpuPercent: number) => ({ pid: 1, cpuPercent, memoryBytes: 0 });

describe("valenceCpuShare", () => {
  it("has nothing to say before the first reading", () => {
    expect(valenceCpuShare(null)).toBeNull();
  });

  it("does not divide by a machine with no cores", () => {
    expect(valenceCpuShare(resources({ cpuCount: 0, serviceCpuPercent: 50 }))).toBeNull();
  });

  it("puts one core of work on the scale of the whole machine", () => {
    expect(valenceCpuShare(resources({ serviceCpuPercent: 100 }))).toBe(25);
  });

  it("counts the conversions, not just the service", () => {
    expect(
      valenceCpuShare(
        resources({ serviceCpuPercent: 20, children: [conversion(180), conversion(200)] }),
      ),
    ).toBe(100);
  });

  it("takes the server’s whole container where it can be read, which already counts its processes", () => {
    expect(
      valenceCpuShare(
        resources({
          deploymentCpuPercent: 300,
          serviceCpuPercent: 20,
          apiCpuPercent: 30,
          children: [conversion(180)],
        }),
      ),
    ).toBe(75);
  });

  it("counts the API server too where there is no container to read", () => {
    expect(
      valenceCpuShare(
        resources({ serviceCpuPercent: 20, apiCpuPercent: 80, children: [conversion(100)] }),
      ),
    ).toBe(50);
  });

  it("adds the requests service and its browser, which live in a container of their own", () => {
    expect(valenceCpuShare(resources({ deploymentCpuPercent: 100, requestsCpuPercent: 60 }))).toBe(
      40,
    );
    expect(
      valenceCpuShare(resources({ deploymentCpuPercent: 100, requestsCpuPercent: Number.NaN })),
    ).toBe(25);
  });

  it("reports an idle service as idle", () => {
    expect(valenceCpuShare(resources())).toBe(0);
  });

  it("never reports more of the machine than there is", () => {
    expect(valenceCpuShare(resources({ cpuCount: 2, children: [conversion(500)] }))).toBe(100);
  });

  it("refuses a reading it cannot make sense of", () => {
    expect(valenceCpuShare(resources({ serviceCpuPercent: Number.NaN }))).toBeNull();
  });
});
