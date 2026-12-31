import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { OriginBadge } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/OriginBadge/OriginBadge";

describe("OriginBadge", () => {
  it("says where a file came from", () => {
    render(<OriginBadge origin={{ source: "download", via: "qBittorrent", link: "linked" }} />);

    expect(screen.getByText("Linked to a download · qBittorrent")).toBeInTheDocument();
  });
});
