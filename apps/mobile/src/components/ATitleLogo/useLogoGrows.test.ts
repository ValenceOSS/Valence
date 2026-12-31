import { renderHook } from "@testing-library/react-native";
import { useHowLargeToDraw } from "@ValenceMobile/hooks/useHowLargeToDraw";
import { useLogoGrows } from "@ValenceMobile/components/ATitleLogo/useLogoGrows";

jest.mock("@ValenceMobile/hooks/useHowLargeToDraw", () => ({
  useHowLargeToDraw: jest.fn(() => 1),
}));

describe("useLogoGrows", () => {
  it("draws a title’s lettering at a phone’s height on a phone", async () => {
    const { result } = await renderHook(() => useLogoGrows());

    expect(result.current).toBe(1);
  });

  it("draws it well beyond the step everything else takes on a tablet", async () => {
    jest.mocked(useHowLargeToDraw).mockReturnValue(1.2);

    const { result } = await renderHook(() => useLogoGrows());

    expect(result.current).toBe(1.8);
  });
});
