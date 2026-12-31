import { describe, expect, it } from "vitest";
import { hdr10PlusMetadata } from "@ValenceTranscoder/fixtures/synthesisedMetadata";

describe("hdr10PlusMetadata", () => {
  it("numbers the frames in order from nought", () => {
    const scenes = hdr10PlusMetadata(5).SceneInfo;

    expect(scenes.map((scene) => scene.SceneFrameIndex)).toEqual([0, 1, 2, 3, 4]);
    expect(scenes.map((scene) => scene.SequenceFrameIndex)).toEqual([0, 1, 2, 3, 4]);
  });

  it("describes a distribution that rises, as a real one does", () => {
    const distribution =
      hdr10PlusMetadata(1).SceneInfo[0]?.LuminanceParameters.LuminanceDistributions;

    const values = distribution?.DistributionValues ?? [];
    const rising = values.every((value, index) => index === 0 || value >= (values[index - 1] ?? 0));

    expect(rising).toBe(true);
    expect(distribution?.DistributionIndex).toHaveLength(values.length);
  });
});
