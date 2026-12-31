import { render } from "@testing-library/react-native";
import { pickFromAMenu } from "@ValenceMobile/testing/pickFromAMenu";
import { AWhoAskedMenu } from "@ValenceMobile/components/TheRequests/components/AWhoAskedMenu/AWhoAskedMenu";

const PEOPLE = [
  ["ash", { name: "Ash", face: "/api/profiles/ash/photo" }],
  ["sam", { name: "Sam", face: null }],
] as const;

describe("AWhoAskedMenu", () => {
  it("narrows the list to the person chosen, and back to everyone", async () => {
    const onChoose = jest.fn();

    await render(<AWhoAskedMenu people={PEOPLE} chosen={null} onChoose={onChoose} />);

    await pickFromAMenu("Sam");
    await pickFromAMenu("Everyone");

    expect(onChoose.mock.calls).toEqual([["sam"], [null]]);
  });

  it("says whose requests are shown", async () => {
    const drawn = await render(
      <AWhoAskedMenu people={PEOPLE} chosen={PEOPLE[1]} onChoose={jest.fn()} />,
    );

    expect(drawn.getByText("Sam")).toBeTruthy();
  });

  it("is left out where only one person has asked for things", async () => {
    const drawn = await render(
      <AWhoAskedMenu people={[PEOPLE[0]]} chosen={null} onChoose={jest.fn()} />,
    );

    expect(drawn.toJSON()).toBeNull();
  });
});
