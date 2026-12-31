import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AskerFace } from "@ValenceScreens/components/AdminArea/components/TitlePage/components/AskerStrip/components/AskerFace/AskerFace";

describe("AskerFace", () => {
  it("draws the initial of somebody with no account here", () => {
    render(<AskerFace asker={{ id: "seerr-7", name: "kit" }} accounts={[]} size="sm" />);

    expect(screen.getByText("K")).toBeInTheDocument();
  });
});
