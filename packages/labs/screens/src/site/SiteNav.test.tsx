import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MotionConfig } from "motion/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ValenceSite } from "@ValenceCore/project/ValenceSite";
import type { InSiteLinkProps } from "@ValenceLabs/screens/site/SiteFooter.types";
import { SiteNav } from "@ValenceLabs/screens/site/SiteNav";

/**
 * Stands in for a site's own router link, marking which links went through it.
 */
const InSite = ({ to, className, children, onClick, onFocus, onPointerEnter }: InSiteLinkProps) => (
  <a
    href={to}
    data-in-site=""
    className={className}
    onClick={onClick}
    onFocus={onFocus}
    onPointerEnter={onPointerEnter}
  >
    {children}
  </a>
);

/**
 * Draws the bar as one of Valence's sites would.
 *
 * @param here - Which site it is drawn on.
 */
const drawOn = (here: ValenceSite = "landing") =>
  render(<SiteNav here={here} pathname="/" InSiteLink={InSite} starCount={1234} />);

afterEach(() => {
  vi.restoreAllMocks();
});

describe("SiteNav", () => {
  it("shows how many people have starred the project, where it is known", () => {
    drawOn();

    expect(screen.getByRole("button", { name: "View the source on GitHub" })).toHaveTextContent(
      "1.2K",
    );
  });

  it("leaves the star count out where it is not known", () => {
    render(<SiteNav here="metrics" pathname="/" InSiteLink={InSite} starCount={null} />);

    expect(screen.getByRole("button", { name: "View the source on GitHub" })).not.toHaveTextContent(
      /\d/,
    );
  });

  it("reaches the main site’s pages by their addresses from a sister site", async () => {
    const user = userEvent.setup();

    drawOn("metrics");

    expect(screen.getAllByRole("link", { name: "Home" })[0]).toHaveAttribute(
      "href",
      "https://getvalence.app",
    );

    await user.click(screen.getByRole("button", { name: "Product" }));

    const features = await screen.findByRole("link", { name: /Features/ });

    expect(features).toHaveAttribute("href", "https://getvalence.app/features");
    expect(features).not.toHaveAttribute("target");
  });

  it("reaches its own site’s pages through the site’s own links", async () => {
    const user = userEvent.setup();

    drawOn("metrics");

    await user.click(screen.getByRole("button", { name: "Resources" }));

    const statistics = await screen.findByRole("link", { name: /Statistics/ });

    expect(statistics).toHaveAttribute("href", "/");
    expect(statistics).toHaveAttribute("data-in-site");
  });

  it("opens grouped product links from the desktop navigation", async () => {
    const user = userEvent.setup();

    drawOn();

    await user.hover(screen.getByRole("button", { name: "Product" }));

    expect(await screen.findByRole("link", { name: /Features/ })).toHaveAttribute(
      "href",
      "/features",
    );
    expect(screen.getByRole("link", { name: /Plugins/ })).toHaveAttribute("href", "/plugins");
    expect(screen.getByRole("link", { name: /Download/ })).toHaveAttribute("href", "/downloads");
  });

  it("slides from one section to the next as the pointer moves along the bar", async () => {
    const user = userEvent.setup();

    drawOn();

    await user.hover(screen.getByRole("button", { name: "Product" }));
    expect(await screen.findByRole("region", { name: "Product" })).toBeInTheDocument();

    await user.hover(screen.getByRole("button", { name: "Resources" }));

    expect(await screen.findByRole("region", { name: "Resources" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Resources" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    expect(screen.getByRole("button", { name: "Product" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  it("still shows a section when the pointer doubles back to it quickly", async () => {
    const user = userEvent.setup();

    drawOn();

    await user.hover(screen.getByRole("button", { name: "Product" }));
    await screen.findByRole("region", { name: "Product" });
    await user.hover(screen.getByRole("button", { name: "Resources" }));
    await user.hover(screen.getByRole("button", { name: "Product" }));

    expect(await screen.findByRole("link", { name: /Features/ })).toBeVisible();
    expect(screen.getByRole("button", { name: "Product" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  });

  it("opens and closes a section by click, for touch and the keyboard", async () => {
    const user = userEvent.setup();

    drawOn();

    const community = screen.getByRole("button", { name: "Community" });

    community.focus();
    await user.keyboard("{Enter}");
    expect(community).toHaveAttribute("aria-expanded", "true");

    await user.keyboard("{Enter}");
    expect(community).toHaveAttribute("aria-expanded", "false");
  });

  it("folds the panel away on escape", async () => {
    const user = userEvent.setup();

    drawOn();

    await user.click(screen.getByRole("button", { name: "Resources" }));
    expect(screen.getByRole("button", { name: "Resources" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );

    await user.keyboard("{Escape}");

    expect(screen.getByRole("button", { name: "Resources" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  it("stays shut when escape is pressed before a hovered section has opened", async () => {
    drawOn();
    vi.useFakeTimers();

    fireEvent.mouseEnter(screen.getByRole("button", { name: "Product" }));
    fireEvent.keyDown(window, { key: "Escape" });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(500);
    });

    expect(screen.getByRole("button", { name: "Product" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );

    vi.useRealTimers();
  });

  it("keeps a section that resting on it opened open when it is then clicked, and shuts it on a second click", async () => {
    drawOn();
    vi.useFakeTimers();

    const resources = screen.getByRole("button", { name: "Resources" });

    fireEvent.mouseEnter(resources);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(500);
    });

    expect(resources).toHaveAttribute("aria-expanded", "true");

    fireEvent.click(resources);

    expect(resources).toHaveAttribute("aria-expanded", "true");

    fireEvent.click(resources);

    expect(resources).toHaveAttribute("aria-expanded", "false");

    vi.useRealTimers();

    await waitFor(() => {
      expect(screen.queryByRole("region", { name: "Resources" })).toBeNull();
    });
  });

  it("opens a section clicked before resting on it has opened it, and shuts it on a second click", async () => {
    drawOn();

    const resources = screen.getByRole("button", { name: "Resources" });

    fireEvent.click(resources);

    expect(resources).toHaveAttribute("aria-expanded", "true");

    fireEvent.click(resources);

    expect(resources).toHaveAttribute("aria-expanded", "false");

    await waitFor(() => {
      expect(screen.queryByRole("region", { name: "Resources" })).toBeNull();
    });
  });

  it("shuts a section opened by a click on the next click, after the pointer leaves and comes back", async () => {
    drawOn();

    const resources = screen.getByRole("button", { name: "Resources" });

    fireEvent.click(resources);
    fireEvent.mouseLeave(resources);
    fireEvent.mouseEnter(resources);
    fireEvent.click(resources);

    expect(resources).toHaveAttribute("aria-expanded", "false");

    await waitFor(() => {
      expect(screen.queryByRole("region", { name: "Resources" })).toBeNull();
    });
  });

  it("opens the project on GitHub, in a new tab", async () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    const user = userEvent.setup();

    drawOn();

    await user.click(screen.getByRole("button", { name: "View the source on GitHub" }));

    expect(open).toHaveBeenCalledWith(
      "https://github.com/ValenceOSS/Valence",
      "_blank",
      "noopener,noreferrer",
    );
  });

  it("opens the Discord, in a new tab", async () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    const user = userEvent.setup();

    drawOn();

    await user.click(screen.getByRole("button", { name: "Join the Discord" }));

    expect(open).toHaveBeenCalledWith(
      "https://discord.gg/uTtcAHMy9N",
      "_blank",
      "noopener,noreferrer",
    );
  });

  it("leads to the statistics site from the main site", async () => {
    const user = userEvent.setup();

    drawOn();

    await user.click(screen.getByRole("button", { name: "Resources" }));

    expect(await screen.findByRole("link", { name: /Statistics/ })).toHaveAttribute(
      "href",
      "https://metrics.getvalence.app",
    );
  });

  it("folds the same places into a menu for narrow screens, with a way to get started", async () => {
    const user = userEvent.setup();

    drawOn();

    await user.click(screen.getByRole("button", { name: "Navigation" }));
    const mobileNav = screen.getByRole("navigation", { name: "Mobile navigation" });

    expect(within(mobileNav).getByRole("link", { name: "Home" })).toHaveAttribute("href", "/");
    expect(within(mobileNav).getByRole("link", { name: "Branding" })).toHaveAttribute(
      "href",
      "/brand",
    );
    expect(within(mobileNav).getByRole("link", { name: "Changelog" })).toHaveAttribute(
      "href",
      "/changelog",
    );
    expect(within(mobileNav).getByRole("link", { name: "GitHub" })).toHaveAttribute(
      "href",
      "https://github.com/ValenceOSS/Valence",
    );
    expect(within(mobileNav).getByRole("link", { name: "Discord" })).toHaveAttribute(
      "href",
      "https://discord.gg/uTtcAHMy9N",
    );
    expect(within(mobileNav).getByRole("link", { name: "Get started" })).toBeInTheDocument();
  });

  it("shuts the narrow-screen menu once a place is chosen or anything outside it is pressed", async () => {
    const user = userEvent.setup();

    drawOn();

    const menu = screen.getByRole("button", { name: "Navigation" });

    await user.click(menu);
    await user.click(
      within(screen.getByRole("navigation", { name: "Mobile navigation" })).getByRole("link", {
        name: "Home",
      }),
    );

    expect(menu).toHaveAttribute("aria-expanded", "false");

    await user.click(menu);
    expect(menu).toHaveAttribute("aria-expanded", "true");

    await user.click(document.body);

    expect(menu).toHaveAttribute("aria-expanded", "false");
  });

  it("holds whatever banner and tools the site hands it", () => {
    render(
      <SiteNav
        here="docs"
        pathname="/"
        InSiteLink={InSite}
        starCount={null}
        banner={<p>A new release is out</p>}
        tools={<button type="button">Search</button>}
        hasSpacer
        isOverHero={false}
      />,
    );

    expect(screen.getByText("A new release is out")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Search" })).toBeInTheDocument();
  });

  it("opens and folds away its sections and its menu for anyone who asked for less motion", async () => {
    const user = userEvent.setup();

    render(
      <MotionConfig reducedMotion="always">
        <SiteNav here="landing" pathname="/plugins/one" InSiteLink={InSite} starCount={null} />
      </MotionConfig>,
    );

    await user.click(screen.getByRole("button", { name: "Product" }));
    expect(await screen.findByRole("region", { name: "Product" })).toBeInTheDocument();

    await user.keyboard("{Escape}");
    await waitFor(() => {
      expect(screen.queryByRole("region", { name: "Product" })).toBeNull();
    });

    await user.click(screen.getByRole("button", { name: "Navigation" }));
    expect(screen.getByRole("navigation", { name: "Mobile navigation" })).toBeInTheDocument();

    await user.keyboard("{Escape}");
    await waitFor(() => {
      expect(screen.queryByRole("navigation", { name: "Mobile navigation" })).toBeNull();
    });
  });

  it("shuts a section once the keyboard moves on past the bar", async () => {
    render(
      <>
        <SiteNav here="landing" InSiteLink={InSite} starCount={null} isShown={false} />
        <button type="button">After the bar</button>
      </>,
    );

    const product = screen.getByRole("button", { name: "Product" });

    await userEvent.click(product);
    expect(product).toHaveAttribute("aria-expanded", "true");

    act(() => {
      screen.getByRole("button", { name: "After the bar" }).focus();
    });

    expect(product).toHaveAttribute("aria-expanded", "false");
    await waitFor(() => {
      expect(screen.queryByRole("region", { name: "Product" })).toBeNull();
    });
  });
});
