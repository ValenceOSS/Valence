import { describe, expect, it } from "vitest";
import { queueUploads } from "@ValenceScreens/components/AdminArea/components/UploadMediaDialog/queueUploads";

const fileAt = (name: string, relativePath = ""): File => {
  const file = new File(["x"], name);

  Object.defineProperty(file, "webkitRelativePath", { value: relativePath });

  return file;
};

describe("queueUploads", () => {
  it("leaves out what the library would not read, and says what", () => {
    const { queued, skipped } = queueUploads("movies", [
      fileAt("Arrival.mkv"),
      fileAt("cover.jpg", "Arrival/cover.jpg"),
      fileAt(".DS_Store"),
    ]);

    expect(queued).toHaveLength(1);
    expect(skipped).toEqual([".DS_Store", "Arrival/cover.jpg"]);
  });

  it("gives every file its own id, even two of the same name from different folders", () => {
    const { queued } = queueUploads("movies", [
      fileAt("a.mkv", "One/a.mkv"),
      fileAt("a.mkv", "Two/a.mkv"),
    ]);

    expect(new Set(queued.map((one) => one.id)).size).toBe(2);
  });

  it("numbers from where it is told, so files added later do not share an id", () => {
    const [later] = queueUploads("movies", [fileAt("a.mkv")], 5).queued;

    expect(later?.id).toBe("5:a.mkv");
  });
});
