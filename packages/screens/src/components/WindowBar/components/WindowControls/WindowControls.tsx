import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import {
  Copy as RestoreIcon,
  Minus as MinimiseIcon,
  Square as MaximiseIcon,
  X as CloseIcon,
} from "@keyline-icons/react";
import type { WindowControlsProps } from "@ValenceScreens/components/WindowBar/components/WindowControls/WindowControls.types";
import { t } from "@ValenceI18n/t";

const MINIMISE_GLYPH = 13;

const MAXIMISE_GLYPH = 11;

const RESTORE_GLYPH = 10;

const STROKE = 1.4;

const CLOSE_GLYPH = 17;

const BLOCK =
  "flex h-auto w-[2.875rem] items-center justify-center self-stretch rounded-none text-text hover:bg-wash-hover active:bg-wash";

const CLOSE =
  "flex h-auto w-[2.875rem] items-center justify-center self-stretch rounded-none text-text hover:bg-error hover:text-error-on active:bg-error/85";

/**
 * Minimise, maximise and close, drawn by the page at the right of the window bar on Windows and
 * Linux, where the system would otherwise lay its own over the top. Each is a flat block the height
 * of the bar, lit under the pointer, and close lights red, as the system's own do. Maximise turns
 * into restore while the window fills the screen. Each glyph is sized to stand as wide as the others,
 * since the square and the pair of squares fill far more of the icon set's grid than the cross does,
 * and all are drawn with one weight of line, which the set would otherwise thin as it shrinks them.
 *
 * @param isMaximised - Whether the window fills the screen, which turns maximise into restore.
 * @param onMinimise - Told to minimise the window.
 * @param onMaximise - Told to maximise the window, or restore it where it is maximised.
 * @param onClose - Told to close the window.
 */
const WindowControls = ({ isMaximised, onMinimise, onMaximise, onClose }: WindowControlsProps) => (
  <div data-slot="window-controls" className="flex items-center self-stretch">
    <span aria-hidden className="mx-1 h-4 w-px bg-line" />

    <Button
      variant="plain"
      tooltip={false}
      aria-label={t("screens.windowBar.minimise")}
      onClick={onMinimise}
      className={BLOCK}
    >
      <Icon of={MinimiseIcon} size={MINIMISE_GLYPH} weight={STROKE} className="size-[0.8125rem]" />
    </Button>

    <Button
      variant="plain"
      tooltip={false}
      aria-label={
        isMaximised ? t("screens.windowBar.restoreDown") : t("screens.windowBar.maximise")
      }
      onClick={onMaximise}
      className={BLOCK}
    >
      <Icon
        of={isMaximised ? RestoreIcon : MaximiseIcon}
        size={isMaximised ? RESTORE_GLYPH : MAXIMISE_GLYPH}
        weight={STROKE}
        className={isMaximised ? "size-2.5" : "size-[0.6875rem]"}
      />
    </Button>

    <Button
      variant="plain"
      tooltip={false}
      aria-label={t("common.close")}
      onClick={onClose}
      className={CLOSE}
    >
      <Icon of={CloseIcon} size={CLOSE_GLYPH} weight={STROKE} className="size-[1.0625rem]" />
    </Button>
  </div>
);

WindowControls.displayName = "WindowControls";

export { WindowControls };
