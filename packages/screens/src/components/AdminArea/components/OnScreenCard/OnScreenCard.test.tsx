import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderInAnAddress } from "@ValenceScreens/testing/renderInAnAddress";
import { OnScreenCard } from "@ValenceScreens/components/AdminArea/components/OnScreenCard/OnScreenCard";

const settings = vi.hoisted(() => ({ findsFaces: false, findsSongs: true }));

const saveOnScreenFinding = vi.hoisted(() =>
  vi.fn<(finding: Partial<typeof settings>) => Promise<boolean>>(),
);

vi.mock("@ValenceClient/admin/fetchAdmin", () => ({
  fetchAdminOverview: () => Promise.resolve({ settings: { ...settings } }),
  saveOnScreenFinding,
}));

beforeEach(() => {
  settings.findsFaces = false;
  settings.findsSongs = true;
  saveOnScreenFinding.mockReset().mockImplementation((finding) => {
    Object.assign(settings, finding);

    return Promise.resolve(true);
  });
});

describe("OnScreenCard", () => {
  it("turns finding the cast on without touching songs", async () => {
    renderInAnAddress(<OnScreenCard />);

    const cast = screen.getByRole("switch", { name: "Recognise the cast" });

    await waitFor(() => {
      expect(screen.getByRole("switch", { name: "Recognise songs" })).toHaveAttribute(
        "aria-checked",
        "true",
      );
    });
    await userEvent.click(cast);

    expect(saveOnScreenFinding).toHaveBeenCalledWith({ findsFaces: true });
    await waitFor(() => {
      expect(cast).toBeEnabled();
    });
    expect(cast).toHaveAttribute("aria-checked", "true");
  });

  it("turns back where it could not be saved", async () => {
    saveOnScreenFinding.mockResolvedValue(false);

    renderInAnAddress(<OnScreenCard />);

    const songs = screen.getByRole("switch", { name: "Recognise songs" });

    await waitFor(() => {
      expect(songs).toHaveAttribute("aria-checked", "true");
    });
    await userEvent.click(songs);

    await waitFor(() => {
      expect(songs).toBeEnabled();
    });
    expect(songs).toHaveAttribute("aria-checked", "true");
  });
});
