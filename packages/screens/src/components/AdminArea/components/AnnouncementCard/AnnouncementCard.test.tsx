import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderInAnAddress } from "@ValenceScreens/testing/renderInAnAddress";
import { fetchAnnouncement } from "@ValenceClient/announcements/fetchAnnouncement";
import { postAnnouncement } from "@ValenceClient/announcements/postAnnouncement";
import { AnnouncementCard } from "./AnnouncementCard";

vi.mock("@ValenceClient/announcements/fetchAnnouncement", () => ({ fetchAnnouncement: vi.fn() }));
vi.mock("@ValenceClient/announcements/postAnnouncement", () => ({ postAnnouncement: vi.fn() }));

/**
 * Puts words in the message box as a paste, which the editor takes in one go, rather than typed a
 * key at a time.
 */
const write = async (user: ReturnType<typeof userEvent.setup>, words: string) => {
  const box = screen.getByRole("textbox", { name: "Message" });

  await user.click(box);
  await user.paste(words);

  return box;
};

beforeEach(() => {
  vi.mocked(fetchAnnouncement).mockResolvedValue(null);
  vi.mocked(postAnnouncement).mockReset().mockResolvedValue(true);
});

describe("AnnouncementCard", () => {
  it("posts what was written, as serious as chosen, for as long as chosen", async () => {
    const user = userEvent.setup({ delay: null });

    renderInAnAddress(<AnnouncementCard />);

    await write(user, "Back at six");
    await user.click(screen.getByRole("combobox", { name: "Type" }));
    await user.click(await screen.findByRole("option", { name: "Urgent" }));
    await user.click(screen.getByRole("button", { name: "Post" }));

    expect(postAnnouncement).toHaveBeenCalledWith({
      text: "Back at six",
      severity: "critical",
      endsAt: null,
    });
  });

  it("sets an end where it is to stay up for a while", async () => {
    const user = userEvent.setup({ delay: null });

    renderInAnAddress(<AnnouncementCard />);

    await write(user, "Back at six");
    await user.click(screen.getByRole("combobox", { name: "Shows for" }));
    await user.click(await screen.findByRole("option", { name: "For an hour" }));
    await user.click(screen.getByRole("button", { name: "Post" }));

    const [draft] = vi.mocked(postAnnouncement).mock.calls[0] ?? [];

    expect(draft?.endsAt).not.toBeNull();
  });

  it("previews what is being written as everybody will see it, and counts it against the limit", async () => {
    const user = userEvent.setup({ delay: null });

    renderInAnAddress(<AnnouncementCard />);

    const preview = screen.getByRole("region", { name: "Preview" });

    expect(
      within(preview).getByText("Server restarting at 10pm").closest(".break-words"),
    ).toHaveClass("text-muted");

    await write(user, "Back at six");

    expect(
      (await within(preview).findByText("Back at six")).closest(".break-words"),
    ).not.toHaveClass("text-muted");
    expect(screen.getByText("11 / 500")).toBeInTheDocument();
  });

  it("formats what is chosen from the toolbar, and posts it in marks", async () => {
    const user = userEvent.setup({ delay: null });

    renderInAnAddress(<AnnouncementCard />);

    const box = await write(user, "back soon");

    await user.keyboard("{Control>}a{/Control}");
    await user.click(
      within(screen.getByRole("toolbar", { name: "Formatting" })).getByRole("button", {
        name: /Bold/,
      }),
    );

    expect((await within(box).findByText("back soon")).tagName).toBe("STRONG");

    await user.click(screen.getByRole("button", { name: "Post" }));

    await waitFor(() => {
      expect(postAnnouncement).toHaveBeenCalledWith(
        expect.objectContaining({ text: "**back soon**" }),
      );
    });
  });

  it("takes the same shortcut for bold that a word processor does", async () => {
    const user = userEvent.setup({ delay: null });

    renderInAnAddress(<AnnouncementCard />);

    const box = await write(user, "back soon");

    await user.keyboard("{Control>}a{/Control}{Control>}b{/Control}");

    expect((await within(box).findByText("back soon")).tagName).toBe("STRONG");
  });

  it("previews a list started with nothing in it yet, without the placeholder, and will not post it", async () => {
    const user = userEvent.setup({ delay: null });

    renderInAnAddress(<AnnouncementCard />);
    await user.click(screen.getByRole("textbox", { name: "Message" }));
    await user.click(screen.getByRole("button", { name: "List (-)" }));

    const preview = screen.getByRole("region", { name: "Preview" });

    expect(within(preview).queryByText("Server restarting at 10pm")).not.toBeInTheDocument();
    expect(preview.querySelector('[class*="before:content"]')).not.toBeNull();
    expect(screen.getByRole("button", { name: "Post" })).toBeDisabled();
  });

  it("will not post nothing", () => {
    renderInAnAddress(<AnnouncementCard />);

    expect(screen.getByRole("button", { name: "Post" })).toBeDisabled();
  });

  it("shows the announcement up now, and takes it down", async () => {
    vi.mocked(fetchAnnouncement).mockResolvedValue({
      id: "a",
      text: "Down for an update",
      severity: "info",
      endsAt: null,
      postedAt: "2026-10-15T09:00:00.000Z",
    });
    const user = userEvent.setup({ delay: null });

    renderInAnAddress(<AnnouncementCard />);

    expect(await screen.findByText("Down for an update")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Take it down" }));

    await waitFor(() => {
      expect(postAnnouncement).toHaveBeenCalledWith(null);
    });
  });

  it("sets a display name so devtools can identify it", () => {
    expect(AnnouncementCard.displayName).toBe("AnnouncementCard");
  });
});
