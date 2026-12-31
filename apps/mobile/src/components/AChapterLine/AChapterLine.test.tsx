import { render } from "@testing-library/react-native";
import { AChapterLine } from "@ValenceMobile/components/AChapterLine/AChapterLine";

describe("AChapterLine", () => {
  it("lights the one being heard, with how long is left of it and a bar of how far in it is", async () => {
    const drawn = await render(
      <AChapterLine
        number={3}
        title="The Passage"
        lasts={300}
        heard={75}
        isCurrent
        onChosen={jest.fn()}
      />,
    );

    expect(drawn.getByRole("button", { name: "The Passage", selected: true })).toBeTruthy();
    expect(drawn.getByText("−3:45")).toBeTruthy();
    expect(drawn.queryByText("5:00")).toBeNull();
    expect(JSON.stringify(drawn.toJSON())).toContain('"width":"25%"');
  });

  it("fills the bar no further than the chapter, and leaves nothing of it past its end", async () => {
    const drawn = await render(
      <AChapterLine
        number={3}
        title="The Passage"
        lasts={300}
        heard={420}
        isCurrent
        onChosen={jest.fn()}
      />,
    );

    expect(drawn.getByText("−0:00")).toBeTruthy();
    expect(JSON.stringify(drawn.toJSON())).toContain('"width":"100%"');
  });

  it("dims a chapter already heard, but not one still to come", async () => {
    const heard = await render(
      <AChapterLine
        number={1}
        title="Part 1"
        lasts={600}
        heard={600}
        isCurrent={false}
        onChosen={jest.fn()}
      />,
    );

    expect(heard.getByText("1").parent).toHaveStyle({ opacity: 0.45 });
    await heard.unmount();

    const toCome = await render(
      <AChapterLine
        number={3}
        title="The Passage"
        lasts={300}
        heard={-300}
        isCurrent={false}
        onChosen={jest.fn()}
      />,
    );

    expect(toCome.getByText("3").parent).not.toHaveStyle({ opacity: 0.45 });
  });

  it("leaves a chapter with no length undimmed before anything is heard", async () => {
    const drawn = await render(
      <AChapterLine
        number={2}
        title="Interlude"
        lasts={0}
        heard={0}
        isCurrent={false}
        onChosen={jest.fn()}
      />,
    );

    expect(drawn.getByText("2").parent).not.toHaveStyle({ opacity: 0.45 });
  });
});
