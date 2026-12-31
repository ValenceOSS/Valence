import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { OnThisPage } from "@ValenceLabsSite/lab/OnThisPage";

describe("OnThisPage", () => {
  it("lists the sections of the page", async () => {
    render(
      <>
        <div className="content">
          <section className="lab-section">
            <h2>Sizes</h2>
          </section>
        </div>
        <OnThisPage slug="button" />
      </>,
    );
    expect(await screen.findByRole("complementary", { name: "On this page" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Sizes" }).getAttribute("href")).toContain(
      "button--sizes",
    );
  });
});
