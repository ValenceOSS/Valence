import { render } from "@testing-library/react-native";
import { ALyricLine } from "@ValenceMobile/components/TheMusicPlayer/components/TheLyrics/components/ALyricLine/ALyricLine";

describe("ALyricLine", () => {
  it("keeps every line sharp for somebody who has asked for less movement", async () => {
    const drawn = await render(
      <ALyricLine words="Far away" standing={{ opacity: 0.35, scale: 0.96, blur: 6 }} isStill />,
    );

    expect(JSON.stringify(drawn.toJSON())).toContain('"radius":0');
  });
});
