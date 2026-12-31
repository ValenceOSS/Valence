import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ServerChoices } from "@ValenceScreens/components/ConnectToServer/components/ServerChoices/ServerChoices";

describe("ServerChoices", () => {
  it("draws nothing where there is nothing to offer, rather than a heading over nothing", () => {
    const { container } = render(
      <ServerChoices title="Recently used" choices={[]} onChoose={() => undefined} />,
    );

    expect(container).toBeEmptyDOMElement();
  });
});
