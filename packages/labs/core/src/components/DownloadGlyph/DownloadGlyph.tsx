import { Download as DownloadIcon } from "@keyline-icons/react";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";

const ARROW = "absolute inset-x-0 h-4 [clip-path:inset(0_0_33.333%_0)] [&>svg]:block";

/**
 * The download mark split along the line between its arrow and its tray, so that pointing at the
 * button around it sinks the arrow down into the tray, vanishing as it passes the rim,
 * while the next arrow comes down into its place, and moving away runs it back. Whoever asked for
 * stillness sees it hold still.
 */
const DownloadGlyph = () => (
  <span aria-hidden className="relative inline-block size-4 shrink-0">
    <span className="absolute inset-0 [clip-path:inset(66.667%_0_0_0)] [&>svg]:block">
      <Icon of={DownloadIcon} size={16} />
    </span>
    <span className="absolute inset-x-0 top-0 h-[12px] overflow-hidden">
      <span className="absolute inset-0 transition-[translate] duration-[380ms] ease-[cubic-bezier(0.23,1,0.32,1)] motion-safe:group-hover:translate-y-[10.667px]">
        <span className={`${ARROW} top-0`}>
          <Icon of={DownloadIcon} size={16} />
        </span>
        <span className={`${ARROW} -top-[10.667px]`}>
          <Icon of={DownloadIcon} size={16} />
        </span>
      </span>
    </span>
  </span>
);

DownloadGlyph.displayName = "DownloadGlyph";

export { DownloadGlyph };
