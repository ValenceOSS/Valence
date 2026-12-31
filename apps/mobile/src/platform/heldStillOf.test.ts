import { heldStillOf } from "@ValenceMobile/platform/heldStillOf";

jest.mock("expo-file-system/legacy", () => ({ documentDirectory: "file:///phone/" }));

describe("heldStillOf", () => {
  it("keeps an episode’s still beside the download it came from", () => {
    expect(heldStillOf("d1")).toBe("file:///phone/held/d1.still.jpg");
  });
});
