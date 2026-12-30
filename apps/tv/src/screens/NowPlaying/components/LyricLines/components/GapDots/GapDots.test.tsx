import { render } from "@testing-library/react-native";
import { GapDots } from "@ValenceTv/screens/NowPlaying/components/LyricLines/components/GapDots/GapDots";

const dotsAt = async (through: number) => {
  const drawn = await render(<GapDots through={through} />);

  return drawn.container.queryAll((node) => node.type === "View" && node.children.length === 0);
};

describe("GapDots", () => {
  it("lights every dot once the gap is over, and never past full", async () => {
    const dots = await dotsAt(2);

    for (const dot of dots) {
      expect(dot).toHaveStyle({ opacity: 1, transform: [{ scale: 1 }] });
    }
  });
});
