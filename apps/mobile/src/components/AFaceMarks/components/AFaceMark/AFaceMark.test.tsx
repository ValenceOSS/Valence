import { render } from "@testing-library/react-native";
import { makeMutable } from "react-native-reanimated";
import { Lock } from "@keyline-icons/react-native/fill";
import { CARRIED_SCALE } from "@ValenceMobile/carrying/CARRIED_SCALE";
import { AFaceMark } from "@ValenceMobile/components/AFaceMarks/components/AFaceMark/AFaceMark";

const STILL = { transform: [{ translateX: 0 }, { translateY: 0 }, { scale: 1 }] };

describe("AFaceMark", () => {
  it("stays where it is on a carried face that is not stretched", async () => {
    const drawn = await render(
      <CARRIED_SCALE.Provider value={makeMutable(1)}>
        <AFaceMark side={100} corner="end" of={Lock} colour="#888888" label="Has a PIN" />
      </CARRIED_SCALE.Provider>,
    );

    expect(drawn.getByLabelText("Has a PIN").parent).toHaveStyle(STILL);
  });

  it("is drawn as a face of the carried size draws it while the face is stretched", async () => {
    const drawn = await render(
      <CARRIED_SCALE.Provider value={makeMutable(2)}>
        <AFaceMark side={100} corner="end" of={Lock} colour="#888888" label="Has a PIN" />
      </CARRIED_SCALE.Provider>,
    );

    expect(drawn.getByLabelText("Has a PIN").parent).not.toHaveStyle(STILL);
  });
});
