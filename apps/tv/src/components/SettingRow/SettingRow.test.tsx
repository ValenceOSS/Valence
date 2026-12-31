import { Clock } from "@keyline-icons/react-native";
import { render } from "@testing-library/react-native";
import type { RenderResult } from "@testing-library/react-native";
import { SettingRow } from "@ValenceTv/components/SettingRow/SettingRow";
import { OVER_THE_LIGHTS } from "@ValenceTv/theme/OVER_THE_LIGHTS";

const rowOf = (drawn: RenderResult, label: string) => drawn.getByText(label).parent?.parent;

describe("SettingRow", () => {
  it("says what it is, what it does and how it stands, all in one name for VoiceOver", async () => {
    const drawn = await render(
      <SettingRow
        label="Theme"
        hint="How Valence looks"
        detail="Dark"
        icon={Clock}
        onPress={jest.fn()}
      />,
    );

    expect(drawn.getByRole("button", { name: "Theme, How Valence looks, Dark" })).toBeTruthy();
    expect(drawn.getByText("How Valence looks")).toHaveStyle({ color: OVER_THE_LIGHTS.color });
    expect(drawn.getByText("Dark")).toHaveStyle({ color: OVER_THE_LIGHTS.color });
  });

  it("is named by its label alone where it says nothing more", async () => {
    const drawn = await render(<SettingRow label="Sign out" onPress={jest.fn()} />);

    expect(drawn.getByRole("button", { name: "Sign out" })).toBeTruthy();
  });

  it("counts what is waiting in what it opens, and nothing when nothing is", async () => {
    const waiting = await render(<SettingRow label="Requests" count={3} onPress={jest.fn()} />);

    expect(waiting.getByText("3")).toBeTruthy();

    const none = await render(<SettingRow label="Requests" count={0} onPress={jest.fn()} />);

    expect(none.queryByText("0")).toBeNull();
  });

  it("draws an arrow only where pressing it opens something", async () => {
    const opens = await render(<SettingRow label="Theme" opensAList onPress={jest.fn()} />);
    const changes = await render(<SettingRow label="Theme" onPress={jest.fn()} />);

    expect(rowOf(opens, "Theme")?.children).toHaveLength(2);
    expect(rowOf(changes, "Theme")?.children).toHaveLength(1);
  });
});
