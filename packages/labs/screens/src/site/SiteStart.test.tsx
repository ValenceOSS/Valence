import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SiteStart } from "@ValenceLabs/screens/site/SiteStart";
import type { InSiteLinkProps } from "@ValenceLabs/screens/site/SiteFooter.types";

/**
 * Stands in for a site's own router link, marking which links went through it.
 */
const InSite = ({ to, className, children }: InSiteLinkProps) => (
  <a href={to} data-in-site="" className={className}>
    {children}
  </a>
);

describe("SiteStart", () => {
  it("reaches the downloads through the main site’s own link on it", () => {
    render(<SiteStart here="landing" InSiteLink={InSite} />);

    const download = screen.getByRole("link", { name: "Download" });

    expect(download).toHaveAttribute("href", "/downloads");
    expect(download).toHaveAttribute("data-in-site");
    expect(screen.getByRole("link", { name: "Docs" })).toHaveAttribute(
      "href",
      "https://docs.getvalence.app",
    );
  });

  it("reaches the docs through the docs’ own link on them", () => {
    render(<SiteStart here="docs" InSiteLink={InSite} />);

    expect(screen.getByRole("link", { name: "Docs" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "Download" })).toHaveAttribute(
      "href",
      "https://getvalence.app/downloads",
    );
  });
});
