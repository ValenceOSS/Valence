import { forgetPlatform, installPlatform } from "@ValenceClient/platform/installPlatform";
import { aFakePlatform } from "@ValenceClient/testing/aFakePlatform";
import { pictureOnThisServer } from "@ValenceMobile/platform/pictureOnThisServer";

beforeEach(() => {
  installPlatform(aFakePlatform({ serverAddress: () => "http://192.168.1.36:8420" }));
});

afterEach(() => {
  forgetPlatform();
});

describe("pictureOnThisServer", () => {
  it("reads a picture elsewhere on the web where it is", () => {
    expect(pictureOnThisServer("https://images.example/cover.jpg")).toBe(
      "https://images.example/cover.jpg",
    );
  });
});
