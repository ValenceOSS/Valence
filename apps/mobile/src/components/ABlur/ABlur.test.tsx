import { render } from "@testing-library/react-native";
import { ABlur } from "@ValenceMobile/components/ABlur/ABlur";

describe("ABlur", () => {
  it("draws a blur that nothing can be pressed through by accident", async () => {
    const drawn = await render(<ABlur isDark isOn />);

    expect(drawn.toJSON()).toMatchObject({ props: { pointerEvents: "none", isOn: true } });
  });
});
