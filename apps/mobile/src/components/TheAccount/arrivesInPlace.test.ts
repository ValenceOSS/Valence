import { makeMutable } from "react-native-reanimated";
import { arrivesInPlace } from "@ValenceMobile/components/TheAccount/arrivesInPlace";

describe("arrivesInPlace", () => {
  it("puts the part where it stands at once", () => {
    expect(arrivesInPlace(makeMutable(393))().initialValues).toEqual({
      transform: [{ translateX: 0 }],
    });
  });

  it("takes over from the swipe, which goes back to nothing", () => {
    const pulled = makeMutable(393);

    arrivesInPlace(pulled)();

    expect(pulled.get()).toBe(0);
  });
});
