import { describe, expect, it, vi } from "vitest";
import { stripIcyTitles } from "@ValenceServer/radio/stripIcyTitles";

const metadata = (said: string): number[] => {
  const bytes = [...new TextEncoder().encode(said)];
  const blocks = Math.ceil(bytes.length / 16);

  return [blocks, ...bytes, ...Array.from({ length: blocks * 16 - bytes.length }, () => 0)];
};

const through = async (
  chunks: number[][],
  every: number,
  onTitle: (title: string | null) => void,
) => {
  const passed: number[] = [];
  const stream = new ReadableStream<Uint8Array>({
    start: (controller) => {
      for (const chunk of chunks) {
        controller.enqueue(new Uint8Array(chunk));
      }

      controller.close();
    },
  }).pipeThrough(stripIcyTitles(every, onTitle));

  for await (const chunk of stream) {
    passed.push(...chunk);
  }

  return passed;
};

describe("stripIcyTitles", () => {
  it("passes the sound through and tells each title the station sends between it", async () => {
    const onTitle = vi.fn();
    const sound = [1, 2, 3, 4];
    const bytes = [
      ...sound,
      ...metadata("StreamTitle='Artist - Song';"),
      5,
      6,
      7,
      8,
      0,
      9,
      10,
      11,
      12,
      ...metadata("StreamTitle='';"),
    ];

    const passed = await through([bytes.slice(0, 6), bytes.slice(6)], 4, onTitle);

    expect(passed).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(onTitle.mock.calls).toEqual([["Artist - Song"], [null]]);
  });
});
