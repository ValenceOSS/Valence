import { render } from "@testing-library/react-native";
import { View } from "react-native";
import { forgetPlatform, installPlatform } from "@ValenceClient/platform/installPlatform";
import { aFakePlatform } from "@ValenceClient/testing/aFakePlatform";
import { theDrawnRoot } from "@ValenceMobile/testing/theDrawnRoot";
import { AFadingCover } from "@ValenceMobile/components/TheNowPlayingBar/components/AFadingCover/AFadingCover";

const theCovers = () => theDrawnRoot().queryAll((node) => node.type === "Image");

beforeEach(() => {
  installPlatform(aFakePlatform());
});

afterEach(() => {
  forgetPlatform();
});

describe("AFadingCover", () => {
  it("lays a new song’s cover over the old one, to bring it in", async () => {
    const drawn = await render(
      <View>
        <AFadingCover uri="http://one.local/a.jpg" />
      </View>,
    );

    await drawn.rerender(
      <View>
        <AFadingCover uri="http://one.local/b.jpg" />
      </View>,
    );

    expect(theCovers()).toHaveLength(2);
    expect(theCovers()[0]).toHaveProp("source", { uri: "http://one.local/a.jpg" });
    expect(theCovers()[1]).toHaveProp("source", { uri: "http://one.local/b.jpg" });
  });

  it("draws a note where the song has no cover", async () => {
    await render(
      <View>
        <AFadingCover uri={null} />
      </View>,
    );

    expect(theCovers()).toHaveLength(0);
  });
});
