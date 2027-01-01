import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { renderInDocsRouter } from "@ValenceDocs/testing/renderInDocsRouter";
import { DocsPageBar } from "@ValenceDocs/components/DocsPageBar/DocsPageBar";

const HEADINGS = [
  { id: "what-you-need", text: "What you need", level: 2 },
  { id: "the-services", text: "The services", level: 2 },
] as const;

/**
 * Draws the strip for one page of the documentation.
 *
 * @param headings - The sections of the page.
 */
const drawBar = (headings: readonly (typeof HEADINGS)[number][] = HEADINGS) =>
  renderInDocsRouter(() => (
    <DocsPageBar sectionTitle="Install" title="Docker Compose" headings={headings} />
  ));

describe("DocsPageBar", () => {
  it("opens the list of pages, and closes it again", async () => {
    const user = userEvent.setup();

    await drawBar();
    await user.click(await screen.findByRole("button", { name: /Open the list of pages/u }));

    expect(await screen.findByRole("dialog", { name: "Documentation pages" })).toBeInTheDocument();

    await user.keyboard("{Escape}");

    await waitFor(() => {
      expect(screen.queryByRole("dialog", { name: "Documentation pages" })).not.toBeInTheDocument();
    });
  });

  it("closes the list of pages once a page is chosen from it", async () => {
    const user = userEvent.setup();

    await drawBar();
    await user.click(await screen.findByRole("button", { name: /Open the list of pages/u }));

    const list = await screen.findByRole("dialog", { name: "Documentation pages" });

    await user.click(within(list).getByRole("button", { name: /Use Valence/u }));
    await user.click(await within(list).findByRole("link", { name: "Audiobooks" }));

    await waitFor(() => {
      expect(screen.queryByRole("dialog", { name: "Documentation pages" })).not.toBeInTheDocument();
    });
  });

  it("lists the sections of the page, and closes once one is chosen", async () => {
    const user = userEvent.setup();

    await drawBar();
    await user.click(await screen.findByRole("button", { name: "On this page" }));

    const outline = await screen.findByRole("dialog", { name: "On this page" });
    const services = within(outline).getByRole("link", { name: "The services" });

    expect(services).toHaveAttribute("href", "#the-services");

    await user.click(services);

    await waitFor(() => {
      expect(screen.queryByRole("dialog", { name: "On this page" })).not.toBeInTheDocument();
    });
  });

  it("offers no list of sections where there is only one", async () => {
    await drawBar(HEADINGS.slice(0, 1));

    expect(
      await screen.findByRole("button", { name: /Open the list of pages/u }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "On this page" })).not.toBeInTheDocument();
  });
});
