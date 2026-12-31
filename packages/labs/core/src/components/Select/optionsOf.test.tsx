import { describe, expect, it } from "vitest";
import { optionsOf } from "@ValenceLabs/core/components/Select/optionsOf";

const Option = (props: { value: string; children: string }) => <span>{props.children}</span>;
Option.displayName = "Option";

const Group = ({ children }: { children: React.ReactNode }) => <div>{children}</div>;
Group.displayName = "Group";

describe("optionsOf", () => {
  it("finds options however deeply grouped", () => {
    const found = optionsOf(
      <>
        <Option value="hd">HD</Option>
        <Group>
          <Option value="4k">4K</Option>
        </Group>
        nothing
      </>,
    );
    expect(found.map((o) => o.value)).toEqual(["hd", "4k"]);
  });
});
