import { describe, expect, it } from "vitest";
import { createFailureLog } from "@ValenceRequests/network/createFailureLog";

/**
 * A failure log that keeps its lines.
 *
 * @returns The lines, and the failure log.
 */
const aFailureLog = () => {
  const lines: string[] = [];

  return { lines, failures: createFailureLog((line) => lines.push(line)) };
};

describe("createFailureLog", () => {
  it("prints a failure once while it repeats, and again when it changes", () => {
    const { lines, failures } = aFailureLog();

    failures.failed("qBittorrent GET /login", "refused", "refused 1");
    failures.failed("qBittorrent GET /login", "refused", "refused 2");
    failures.failed("qBittorrent GET /login", "503", "answered 503");

    expect(lines).toEqual(["refused 1", "answered 503"]);
  });

  it("prints an answer only after a failure, and forgets the failure", () => {
    const { lines, failures } = aFailureLog();

    failures.answered("Sonarr GET /queue", "Sonarr: GET /queue");
    failures.failed("Sonarr GET /queue", "503", "answered 503");
    failures.answered("Sonarr GET /queue", "Sonarr: GET /queue");
    failures.answered("Sonarr GET /queue", "Sonarr: GET /queue");
    failures.failed("Sonarr GET /queue", "503", "answered 503");

    expect(lines).toEqual(["answered 503", "Sonarr: GET /queue answers again.", "answered 503"]);
  });

  it("keeps each call apart", () => {
    const { lines, failures } = aFailureLog();

    failures.failed("Sonarr GET /queue", "503", "queue");
    failures.failed("Radarr GET /queue", "503", "radarr queue");
    failures.answered("Radarr GET /queue", "Radarr: GET /queue");
    failures.failed("Sonarr GET /queue", "503", "queue again");

    expect(lines).toEqual(["queue", "radarr queue", "Radarr: GET /queue answers again."]);
  });

  it("forgets the oldest failure once a thousand are kept", () => {
    const { lines, failures } = aFailureLog();

    for (let path = 0; path <= 1000; path += 1) {
      failures.failed(`Indexer GET /search/${path.toString()}`, "503", path.toString());
    }

    failures.failed("Indexer GET /search/1", "503", "still kept");
    failures.failed("Indexer GET /search/0", "503", "forgotten, so printed again");

    expect(lines).toHaveLength(1002);
    expect(lines.at(-1)).toBe("forgotten, so printed again");
  });
});
