import { fireEvent, render, screen, within } from "@testing-library/react";
import { usePathname } from "next/navigation";
import { describe, expect, it, vi } from "vitest";
import { MetricsShell } from "@ValenceMetrics/components/MetricsShell/MetricsShell";

const { push } = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock("next/navigation", () => ({
  usePathname: vi.fn(() => "/"),
  useRouter: () => ({ push }),
}));

describe("MetricsShell", () => {
  it("leads back to the main site from the bar", () => {
    render(
      <MetricsShell starCount={null}>
        <p>The page</p>
      </MetricsShell>,
    );

    expect(screen.getAllByRole("link", { name: "Home" })[0]).toHaveAttribute(
      "href",
      "https://getvalence.app",
    );
  });

  it("turns to the other page as soon as it is chosen, and settles once it has arrived", () => {
    const { rerender } = render(
      <MetricsShell starCount={null}>
        <p>The figures</p>
      </MetricsShell>,
    );

    fireEvent.click(screen.getAllByRole("link", { name: "About this data" }).at(-1)!);

    expect(push).toHaveBeenCalledWith("/about", { scroll: false });
    expect(screen.getByRole("heading", { name: "About this data" })).toBeInTheDocument();
    expect(screen.getByText("The figures")).toBeInTheDocument();

    vi.mocked(usePathname).mockReturnValue("/about");
    rerender(
      <MetricsShell starCount={null}>
        <p>What is sent</p>
      </MetricsShell>,
    );

    expect(screen.getByText("What is sent")).toBeInTheDocument();
    expect(screen.queryByText("The figures")).not.toBeInTheDocument();

    vi.mocked(usePathname).mockReturnValue("/");
    rerender(
      <MetricsShell starCount={null}>
        <p>The figures</p>
      </MetricsShell>,
    );

    expect(screen.getByRole("heading", { name: "How Valence is run" })).toBeInTheDocument();
  });

  it("says so where the address is no page of the site, with the way back to the figures", () => {
    vi.mocked(usePathname).mockReturnValue("/nowhere");
    render(<MetricsShell starCount={null}>{null}</MetricsShell>);

    expect(screen.getByRole("heading", { name: "That page is not here" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "The figures as JSON" })).not.toBeInTheDocument();
    expect(
      within(screen.getByRole("navigation", { name: "Pages" })).getByRole("link", {
        name: "Statistics",
      }),
    ).toHaveAttribute("href", "/");
  });
});
