import { largerSizes } from "@ValenceMobile/platform/largerSizes";

describe("largerSizes", () => {
  it("draws every declared size larger", () => {
    const styles = largerSizes(1.5)({
      card: { width: 100, height: 40, padding: 8, fontSize: 16, top: 2, gap: 4 },
    });

    expect(styles.card).toEqual({
      width: 150,
      height: 60,
      padding: 12,
      fontSize: 24,
      top: 3,
      gap: 6,
    });
  });

  it("leaves what is not a size, and sizes not given as numbers, as they were", () => {
    const styles = largerSizes(2)({
      card: { width: "50%", opacity: 0.5, flex: 1, zIndex: 3, color: "#ffffff" },
    });

    expect(styles.card).toEqual({
      width: "50%",
      opacity: 0.5,
      flex: 1,
      zIndex: 3,
      color: "#ffffff",
    });
  });

  it("keeps a pill a pill", () => {
    const styles = largerSizes(2)({ pill: { borderRadius: 999, borderTopLeftRadius: 12 } });

    expect(styles.pill).toEqual({ borderRadius: 999, borderTopLeftRadius: 24 });
  });

  it("draws a style handed on whole into another set no larger a second time", () => {
    const larger = largerSizes(2);
    const first = larger({ box: { width: 10 } });
    const second = larger({ box: first.box });

    expect(second.box).toEqual({ width: 20 });
  });
});
