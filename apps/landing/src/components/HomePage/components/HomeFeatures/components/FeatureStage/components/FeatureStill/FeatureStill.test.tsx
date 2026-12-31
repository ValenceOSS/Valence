import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { HOME_FEATURES } from "@ValenceLanding/components/HomePage/components/HomeFeatures/HOME_FEATURES";
import { FeatureStill } from "@ValenceLanding/components/HomePage/components/HomeFeatures/components/FeatureStage/components/FeatureStill/FeatureStill";

describe("FeatureStill", () => {
  afterEach(() => {
    cleanup();
    document.documentElement.removeAttribute("data-theme");
  });

  it.each(["light", "dark"])(
    "shows the %s picture, fetched only when the page comes near",
    (theme) => {
      const [library] = HOME_FEATURES;

      if (library === undefined) {
        throw new Error("There is nothing to show");
      }

      document.documentElement.setAttribute("data-theme", theme);
      render(<FeatureStill shown={library} />);

      const picture = screen.getByAltText("Valence open on Films and shows");

      expect(picture).toHaveAttribute("src", `/features/library-${theme}-960.webp`);
      expect(picture).toHaveAttribute("loading", "lazy");
      expect(picture).toHaveAttribute("width");
      expect(picture).toHaveAttribute("height");
    },
  );
});
