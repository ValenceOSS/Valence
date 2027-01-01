import { Platform } from "react-native";
import { roomAtTheEdge } from "@ValenceTv/theme/roomAtTheEdge";

const was = Platform.OS;

afterEach(() => {
  Platform.OS = was;
});

describe("roomAtTheEdge", () => {
  it("leaves room at both ends of a list running along the screen on Android", () => {
    Platform.OS = "android";

    expect(roomAtTheEdge("along")).toEqual({ fadingEdgeLength: 64 });
  });

  it("leaves the top of a list running down the screen alone, where its heading is", () => {
    Platform.OS = "android";

    expect(roomAtTheEdge("down")).toEqual({
      fadingEdgeLength: { start: 0, end: 96 },
    });
  });

  it("asks for nothing on an Apple TV, which leaves the room itself", () => {
    Platform.OS = "ios";

    expect(roomAtTheEdge("along")).toEqual({});
    expect(roomAtTheEdge("down")).toEqual({});
  });
});
