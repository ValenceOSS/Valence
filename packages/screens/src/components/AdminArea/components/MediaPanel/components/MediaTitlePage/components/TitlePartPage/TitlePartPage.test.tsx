import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { CacheScope } from "@ValenceClient/testing/CacheScope";
import { TitlePartPage } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/MediaTitlePage/components/TitlePartPage/TitlePartPage";
import type { ComponentProps } from "react";

const drawn = (change: Partial<ComponentProps<typeof TitlePartPage>> = {}) => {
  const onTrail = vi.fn();
  const onTab = vi.fn();
  const onPrevious = vi.fn();
  const onNext = vi.fn();

  render(
    <TitlePartPage
      scope="episode"
      mediaId="e2"
      name="The Second"
      aside="S01E02"
      imageUrl={null}
      trail={[
        { value: "media", label: "Media" },
        { value: "show", label: "A Show" },
        { value: "season", label: "Season 1" },
        { value: "here", label: "The Second" },
      ]}
      onTrail={onTrail}
      badges={<span>1080p</span>}
      facts={[{ label: "Show", value: "A Show" }]}
      actions={null}
      tab="files"
      onTab={onTab}
      filesLabel="File"
      files={<span>The file</span>}
      onPrevious={onPrevious}
      onNext={onNext}
      {...change}
    />,
    { wrapper: CacheScope },
  );

  return { onTrail, onTab, onPrevious, onNext };
};

describe("TitlePartPage", () => {
  it("goes back up the trail to the step pressed", async () => {
    const { onTrail } = drawn();

    await userEvent.setup().click(screen.getByRole("button", { name: "Season 1" }));

    expect(onTrail).toHaveBeenCalledWith("season");
  });

  it("steps to the one before and after it, by button and by J and K", async () => {
    const { onPrevious, onNext } = drawn();
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "Next" }));
    await user.keyboard("k");

    expect(onNext).toHaveBeenCalledTimes(1);
    expect(onPrevious).toHaveBeenCalledTimes(1);
  });
});
