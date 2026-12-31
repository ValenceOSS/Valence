import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { aPersonOnScreen } from "@ValenceClient/testing/aPersonOnScreen";
import { describe, expect, it, vi } from "vitest";
import { aSongOnScreen } from "@ValenceClient/testing/aSongOnScreen";
import { renderInAnAddress } from "@ValenceScreens/testing/renderInAnAddress";
import { OnScreenMenu } from "@ValenceScreens/components/VideoPlayer/components/OnScreenMenu/OnScreenMenu";

vi.mock("@ValenceClient/music/useMyPlaylists", () => ({
  useMyPlaylists: () => ({ mine: [], changed: vi.fn() }),
}));

const PERSON = aPersonOnScreen(7, { name: "Mara Quill", role: "The Keeper" });

describe("OnScreenMenu", () => {
  it("lists the song and the people in the scene, and holds the bar while it is open", async () => {
    const onOpenPerson = vi.fn();
    const onOpenChange = vi.fn();

    renderInAnAddress(
      <OnScreenMenu
        now={{ people: [PERSON], song: aSongOnScreen() }}
        onOpenPerson={onOpenPerson}
        onOpenAlbum={vi.fn()}
        onOpenChange={onOpenChange}
      />,
    );
    await userEvent.click(await screen.findByRole("button", { name: "Who’s on screen" }));

    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(screen.getByText("First Light")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /The Keeper/ }));
    expect(onOpenPerson).toHaveBeenCalledWith(7);
  });

  it("says so where nobody is recognised", async () => {
    renderInAnAddress(
      <OnScreenMenu
        now={{ people: [], song: null }}
        onOpenPerson={vi.fn()}
        onOpenAlbum={vi.fn()}
      />,
    );
    await userEvent.click(await screen.findByRole("button", { name: "Who’s on screen" }));

    expect(screen.getByText("Nobody recognised in this scene")).toBeInTheDocument();
  });

  it("keeps who was there as it opened, and lets the bar go when it is taken away", async () => {
    const onOpenChange = vi.fn();
    const menu = (people: (typeof PERSON)[]) => (
      <OnScreenMenu
        now={{ people, song: null }}
        onOpenPerson={vi.fn()}
        onOpenAlbum={vi.fn()}
        onOpenChange={onOpenChange}
      />
    );

    const { rerender, unmount } = renderInAnAddress(menu([PERSON]));
    await userEvent.click(await screen.findByRole("button", { name: "Who’s on screen" }));
    expect(await screen.findByText("Mara Quill")).toBeInTheDocument();

    rerender(menu([]));
    expect(screen.getByText("Mara Quill")).toBeInTheDocument();

    unmount();
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
  });
});
