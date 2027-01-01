import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { InSiteLinkProps } from "@ValenceLabs/screens/site/SiteFooter.types";
import { NavLink } from "@ValenceLabs/screens/site/NavLink";

/**
 * Stands in for a site's own router link, marking which links went through it.
 */
const InSite = ({ to, className, children, onClick }: InSiteLinkProps) => (
  <a href={to} data-in-site="" className={className} onClick={onClick}>
    {children}
  </a>
);

describe("NavLink", () => {
  it("reaches a page on this site through the site’s own link", () => {
    render(
      <NavLink
        target={{ site: "landing", path: "/tour" }}
        here="landing"
        InSiteLink={InSite}
        className=""
      >
        Tour
      </NavLink>,
    );

    const link = screen.getByRole("link", { name: "Tour" });

    expect(link).toHaveAttribute("href", "/tour");
    expect(link).toHaveAttribute("data-in-site");
  });

  it("leads to a sister site by its whole address, in this same tab", () => {
    render(
      <NavLink
        target={{ site: "landing", path: "/tour" }}
        here="metrics"
        InSiteLink={InSite}
        className=""
      >
        Tour
      </NavLink>,
    );

    const link = screen.getByRole("link", { name: "Tour" });

    expect(link).toHaveAttribute("href", "https://getvalence.app/tour");
    expect(link).not.toHaveAttribute("data-in-site");
    expect(link).not.toHaveAttribute("target");
  });
});
