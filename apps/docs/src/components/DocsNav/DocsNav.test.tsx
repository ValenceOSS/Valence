import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DocsNav } from "@ValenceDocs/components/DocsNav/DocsNav";
import { renderInDocsRouter } from "@ValenceDocs/testing/renderInDocsRouter";

const sections = [
  {
    id: "start",
    title: "Getting started",
    items: [{ path: "/start/introduction", title: "Introduction", order: 1 }],
  },
];

describe("DocsNav", () => {
  it("lists each section with its pages", async () => {
    await renderInDocsRouter(() => <DocsNav sections={sections} />);

    expect(await screen.findByText("Getting started")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Introduction" })).toHaveAttribute(
      "href",
      "/start/introduction",
    );
  });
});
