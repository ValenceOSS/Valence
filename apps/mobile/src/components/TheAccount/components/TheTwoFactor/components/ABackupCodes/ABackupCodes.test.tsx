import { render } from "@testing-library/react-native";
import { ABackupCodes } from "@ValenceMobile/components/TheAccount/components/TheTwoFactor/components/ABackupCodes/ABackupCodes";

describe("ABackupCodes", () => {
  it("lets each code be selected and copied", async () => {
    const drawn = await render(<ABackupCodes codes={["aaaa-1111"]} />);

    expect(drawn.getByText("aaaa-1111")).toHaveProp("selectable", true);
  });
});
