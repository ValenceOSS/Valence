import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { PersonPortraits } from "@ValenceScreens/components/PersonDialog/components/PersonPortraits/PersonPortraits";

const pictureShown = () => document.querySelector("img")?.getAttribute("src");

describe("PersonPortraits", () => {
  it("shows a lone portrait with nothing to turn", () => {
    render(<PersonPortraits portraits={["/one.jpg"]} />);

    expect(pictureShown()).toBe("/one.jpg");
    expect(screen.queryByRole("button", { name: "Next" })).not.toBeInTheDocument();
  });

  it("turns through several portraits both ways, round from the last to the first", async () => {
    const user = userEvent.setup();

    render(<PersonPortraits portraits={["/one.jpg", "/two.jpg"]} />);

    await user.click(screen.getByRole("button", { name: "Next" }));

    expect(pictureShown()).toBe("/two.jpg");

    await user.click(screen.getByRole("button", { name: "Next" }));

    expect(pictureShown()).toBe("/one.jpg");

    await user.click(screen.getByRole("button", { name: "Previous" }));

    expect(pictureShown()).toBe("/two.jpg");
  });

  it("goes straight to a portrait from its dot", async () => {
    render(<PersonPortraits portraits={["/one.jpg", "/two.jpg", "/three.jpg"]} />);

    await userEvent.setup().click(screen.getByRole("button", { name: "Show page 3" }));

    expect(pictureShown()).toBe("/three.jpg");
  });
});
