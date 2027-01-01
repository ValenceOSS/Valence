import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MotionConfig } from "motion/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SiteFooter } from "@ValenceLabs/screens/site/SiteFooter";
import type { InSiteLinkProps } from "@ValenceLabs/screens/site/SiteFooter.types";

/**
 * Stands in for a site's own router link, marking which links went through it.
 */
const InSite = ({ to, className, children }: InSiteLinkProps) => (
  <a href={to} data-in-site="" className={className}>
    {children}
  </a>
);

afterEach(() => {
  vi.restoreAllMocks();
  delete document.documentElement.dataset["valenceScroller"];
});

describe("SiteFooter", () => {
  it("reaches the landing pages through the landing site’s own links when it is on it", () => {
    render(<SiteFooter here="landing" InSiteLink={InSite} />);

    const privacy = screen.getByRole("link", { name: "Privacy" });

    expect(privacy).toHaveAttribute("href", "/privacy");
    expect(privacy).toHaveAttribute("data-in-site");
    expect(screen.getByRole("link", { name: "Quick start" })).toHaveAttribute(
      "href",
      "https://docs.getvalence.app/start/quick-start",
    );
  });

  it("reaches the docs through the docs’ own links when it is on them", () => {
    render(<SiteFooter here="docs" InSiteLink={InSite} />);

    expect(screen.getByRole("link", { name: "Quick start" })).toHaveAttribute(
      "href",
      "/start/quick-start",
    );
    expect(screen.getByRole("link", { name: "Terms" })).toHaveAttribute(
      "href",
      "https://getvalence.app/terms",
    );
    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute(
      "href",
      "https://getvalence.app",
    );
  });

  it("reaches the statistics through the statistics site’s own links when it is on it", () => {
    render(<SiteFooter here="metrics" InSiteLink={InSite} />);

    const statistics = screen.getByRole("link", { name: "Statistics" });

    expect(statistics).toHaveAttribute("href", "/");
    expect(statistics).toHaveAttribute("data-in-site");
    expect(screen.getByRole("link", { name: "Privacy" })).toHaveAttribute(
      "href",
      "https://getvalence.app/privacy",
    );
  });

  it("opens the source and the Discord, each in a new tab", async () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    const user = userEvent.setup();

    render(<SiteFooter here="landing" InSiteLink={InSite} />);
    await user.click(screen.getByRole("button", { name: "View the source on GitHub" }));

    expect(open).toHaveBeenLastCalledWith(
      "https://github.com/ValenceOSS/Valence",
      "_blank",
      "noopener,noreferrer",
    );

    await user.click(screen.getByRole("button", { name: "Join the Discord" }));

    expect(open).toHaveBeenLastCalledWith(
      "https://discord.gg/uTtcAHMy9N",
      "_blank",
      "noopener,noreferrer",
    );
  });

  it("glides back to the top of the page", async () => {
    const scrollTo = vi.spyOn(window, "scrollTo").mockReturnValue(undefined);

    render(<SiteFooter here="landing" InSiteLink={InSite} />);
    await userEvent.click(screen.getByRole("button", { name: "Back to top" }));

    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });
  });

  it("jumps back to the top for anyone who asked for less motion", async () => {
    const scrollTo = vi.spyOn(window, "scrollTo").mockReturnValue(undefined);

    render(
      <MotionConfig reducedMotion="always">
        <SiteFooter here="landing" InSiteLink={InSite} />
      </MotionConfig>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Back to top" }));

    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "auto" });
  });

  it("goes back to the top of the body where the page scrolls there", async () => {
    const scrollTo = vi.fn();

    document.documentElement.dataset["valenceScroller"] = "body";
    document.body.scrollTo = scrollTo;
    render(<SiteFooter here="landing" InSiteLink={InSite} />);
    await userEvent.click(screen.getByRole("button", { name: "Back to top" }));

    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });
    Reflect.deleteProperty(document.body, "scrollTo");
  });
});
