import { Animated, Text } from "react-native";
import { render } from "@testing-library/react-native";
import { FadeIn } from "@ValenceTv/components/FadeIn/FadeIn";

describe("FadeIn", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("starts all but invisible and fades all the way up", async () => {
    const timing = jest.spyOn(Animated, "timing");
    const drawn = await render(
      <FadeIn>
        <Text>Home</Text>
      </FadeIn>,
    );

    expect(drawn.toJSON()).toHaveStyle({ opacity: 0.1 });
    expect(timing).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ toValue: 1, delay: 0 }),
    );
  });

  it("does not fade in while it is hidden, and does once it is shown", async () => {
    const timing = jest.spyOn(Animated, "timing");
    const drawn = await render(
      <FadeIn isShown={false}>
        <Text>Home</Text>
      </FadeIn>,
    );

    expect(timing).not.toHaveBeenCalled();

    await drawn.rerender(
      <FadeIn isShown>
        <Text>Home</Text>
      </FadeIn>,
    );

    expect(timing).toHaveBeenCalledTimes(1);
  });
});
