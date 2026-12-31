import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { FilePlaces } from "@ValenceLabs/core/components/FileManager/components/FilePlaces/FilePlaces";

describe("FilePlaces", () => {
  it("names the place the open folder is in and goes to another from its menu", async () => {
    const onNavigate = vi.fn();
    render(
      <FilePlaces
        label="Places"
        places={[
          { id: "/films", label: "Films" },
          { id: "/shows", label: "Shows" },
        ]}
        current={["/", "/films"]}
        onNavigate={onNavigate}
      />,
    );
    const trigger = screen.getByRole("button", { name: "Places" });
    expect(trigger).toHaveTextContent("Films");
    await userEvent.click(trigger);
    await userEvent.click(await screen.findByRole("menuitem", { name: "Shows" }));
    expect(onNavigate).toHaveBeenCalledWith("/shows");
  });
});
