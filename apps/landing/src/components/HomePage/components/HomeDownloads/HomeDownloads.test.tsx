import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { HomeDownloads } from "@ValenceLanding/components/HomePage/components/HomeDownloads/HomeDownloads";

describe("HomeDownloads", () => {
  it("offers the phone app from the App Store, and says how to get it on Android", async () => {
    const user = userEvent.setup();

    render(<HomeDownloads />);

    await user.click(screen.getByRole("button", { name: "Mobile" }));

    expect(screen.getByText("Valence for iPhone and iPad")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Download on the App Store" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Android" }));

    expect(screen.getByText("Android is not on Google Play yet.")).toBeInTheDocument();
  });
});
