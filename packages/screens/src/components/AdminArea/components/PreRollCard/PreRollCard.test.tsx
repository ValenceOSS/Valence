import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithAnswers } from "@ValenceScreens/testing/renderWithAnswers";
import { PreRollCard } from "@ValenceScreens/components/AdminArea/components/PreRollCard/PreRollCard";

const SETUP = {
  isOn: true,
  folder: "/media/pre-roll",
  playsBefore: "films" as const,
  order: "shuffle" as const,
  most: 1,
  clips: [],
  isFolderReadable: true,
};

const fetched = vi.hoisted(() => ({ fetchPreRollSetup: vi.fn() }));

const saved = vi.hoisted(() => ({ savePreRollSetup: vi.fn() }));

vi.mock("@ValenceClient/admin/fetchPreRollSetup", () => fetched);
vi.mock("@ValenceClient/admin/savePreRollSetup", () => saved);

const ruled = vi.hoisted(() => ({ savePreRollRule: vi.fn() }));

vi.mock("@ValenceClient/admin/savePreRollRule", () => ruled);

beforeEach(() => {
  fetched.fetchPreRollSetup.mockResolvedValue(SETUP);
});

describe("PreRollCard", () => {
  it("says where the folder holds no clips", async () => {
    renderWithAnswers(<PreRollCard />);

    expect(
      await screen.findByText("There are no MP4, M4V or MOV files in that folder."),
    ).toBeInTheDocument();
  });

  it("saves what it plays before as it is chosen, keeping the folder", async () => {
    const user = userEvent.setup();
    saved.savePreRollSetup.mockResolvedValue({ ...SETUP, playsBefore: "episodes" });

    renderWithAnswers(<PreRollCard />);

    await user.click(await screen.findByRole("button", { name: "Episodes" }));

    expect(saved.savePreRollSetup).toHaveBeenCalledWith({
      isOn: true,
      playsBefore: "episodes",
      order: "shuffle",
      most: 1,
      folder: "/media/pre-roll",
    });
  });

  it("switches one clip off, keeping the rest of what it follows", async () => {
    const user = userEvent.setup();
    const held = { ...SETUP, clips: [{ id: "0123456789abcdef", name: "Ident", rule: null }] };
    fetched.fetchPreRollSetup.mockResolvedValue(held);
    ruled.savePreRollRule.mockResolvedValue(held);

    renderWithAnswers(<PreRollCard />);

    await user.click(await screen.findByRole("switch", { name: "Play Ident" }));

    expect(ruled.savePreRollRule).toHaveBeenCalledWith(
      "0123456789abcdef",
      expect.objectContaining({ isOn: false, points: ["beforeFilms"] }),
    );
  });

  it("saves the points chosen for a clip from its own dialog", async () => {
    const user = userEvent.setup();
    const held = { ...SETUP, clips: [{ id: "0123456789abcdef", name: "Ident", rule: null }] };
    fetched.fetchPreRollSetup.mockResolvedValue(held);
    ruled.savePreRollRule.mockResolvedValue(held);

    renderWithAnswers(<PreRollCard />);

    await user.click(await screen.findByRole("button", { name: "Edit Ident" }));
    await user.click(await screen.findByRole("checkbox", { name: "After the credits" }));
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(ruled.savePreRollRule).toHaveBeenLastCalledWith(
      "0123456789abcdef",
      expect.objectContaining({ points: ["beforeFilms", "afterCredits"] }),
    );
  });
});
