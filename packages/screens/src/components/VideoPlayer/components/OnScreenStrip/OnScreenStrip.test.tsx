import { fireEvent, screen } from "@testing-library/react";
import { aPersonOnScreen } from "@ValenceClient/testing/aPersonOnScreen";
import { describe, expect, it, vi } from "vitest";
import { aSongOnScreen } from "@ValenceClient/testing/aSongOnScreen";
import { renderInAnAddress } from "@ValenceScreens/testing/renderInAnAddress";
import { OnScreenStrip } from "@ValenceScreens/components/VideoPlayer/components/OnScreenStrip/OnScreenStrip";

describe("OnScreenStrip", () => {
  it("shows the song and the first few people, and keeps a press from the film beneath", async () => {
    const onOpenPerson = vi.fn();
    const onFilm = vi.fn();

    renderInAnAddress(
      <div onPointerUp={onFilm} onClick={onFilm} role="presentation">
        <OnScreenStrip
          now={{
            people: Array.from({ length: 9 }, (_, at) => aPersonOnScreen(at + 1)),
            song: aSongOnScreen(),
          }}
          onOpenPerson={onOpenPerson}
          onOpenAlbum={vi.fn()}
        />
      </div>,
    );

    const first = await screen.findByRole("button", { name: /Person 1/ });

    fireEvent.pointerUp(first);
    fireEvent.click(first);

    expect(onOpenPerson).toHaveBeenCalledWith(1);
    expect(onFilm).not.toHaveBeenCalled();
    expect(screen.getAllByRole("listitem")).toHaveLength(7);
  });
});
