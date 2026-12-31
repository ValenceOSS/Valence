import { render } from "@testing-library/react-native";
import { Platform } from "react-native";
import { t } from "@ValenceI18n/t";
import { AChoiceRow } from "@ValenceMobile/components/TheAccount/components/TheScreenTime/components/AChoiceRow/AChoiceRow";

const TITLE = t("screens.householdProfiles.whatCounts");

const EVERYTHING = t("common.everything");

const ONLY_VIDEO = t("screens.householdProfiles.onlyVideo");

const ITEMS = [
  { id: "everything", label: EVERYTHING },
  { id: "video", label: ONLY_VIDEO },
];

describe("AChoiceRow", () => {
  describe("where the phone has no such menu", () => {
    const was = Platform.OS;

    beforeEach(() => {
      Platform.OS = "android";
    });

    afterEach(() => {
      Platform.OS = was;
    });

    it("lays the choices out side by side, the one chosen picked", async () => {
      const drawn = await render(
        <AChoiceRow title={TITLE} items={ITEMS} value="everything" onSelect={jest.fn()} />,
      );

      expect(drawn.getByRole("button", { name: EVERYTHING, selected: true })).toBeTruthy();
      expect(drawn.getByRole("button", { name: ONLY_VIDEO, selected: false })).toBeTruthy();
    });
  });
});
