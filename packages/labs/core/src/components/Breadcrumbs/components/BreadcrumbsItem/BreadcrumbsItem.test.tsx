import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BreadcrumbsItem } from "@ValenceLabs/core/components/Breadcrumbs/components/BreadcrumbsItem/BreadcrumbsItem";

describe("BreadcrumbsItem", () => {
  it("is a link with one", () => {
    render(
      <BreadcrumbsItem
        crumb={{ value: "films", label: "Films", href: "/films" }}
        here={false}
        size="sm"
      />,
    );
    expect(screen.getByRole("link", { name: "Films" })).toHaveAttribute("href", "/films");
  });
});
