import { cn } from "@ValenceLabs/core/functions/cn";
import { PreviewWindow } from "@ValenceScreens/components/ThemePreview/components/PreviewWindow/PreviewWindow";
import type { ThemePreviewProps } from "@ValenceScreens/components/ThemePreview/ThemePreview.types";

/**
 * A small picture of Valence in a theme, so a theme is chosen by how it looks rather than by its
 * name. Following the system is drawn as both, light on one side and dark on the other, since it
 * is whichever the device is in.
 *
 * @param theme - Which theme to picture.
 */
const ThemePreview = ({ theme }: ThemePreviewProps) => (
  <span className="relative block aspect-[16/10] w-full overflow-hidden rounded-lg ring-1 ring-line">
    <PreviewWindow
      shade={theme === "dark" ? "dark" : "light"}
      className={cn(
        "absolute inset-0",
        theme === "system" && "[clip-path:polygon(0_0,61%_0,41%_100%,0_100%)]",
      )}
    />

    {theme === "system" ? (
      <PreviewWindow
        shade="dark"
        className="absolute inset-0 [clip-path:polygon(60%_0,100%_0,100%_100%,40%_100%)]"
      />
    ) : null}
  </span>
);

ThemePreview.displayName = "ThemePreview";

export { ThemePreview };
