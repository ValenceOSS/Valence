import { Download, CircleQuestion } from "@keyline-icons/react/fill";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { HistoryArrows } from "@ValenceLabs/core/components/HistoryArrows/HistoryArrows";
import { Progress } from "@ValenceLabs/core/components/Progress/Progress";
import { SidebarToggle } from "@ValenceLabs/core/components/SidebarToggle/SidebarToggle";
import { NotificationBell } from "@ValenceScreens/components/NotificationBell/NotificationBell";
import { cn } from "@ValenceLabs/core/functions/cn";
import { WindowControls } from "@ValenceScreens/components/WindowBar/components/WindowControls/WindowControls";
import type { WindowBarProps } from "@ValenceScreens/components/WindowBar/WindowBar.types";
import { t } from "@ValenceI18n/t";

/**
 * The strip a frameless window draws along its own top, where the system would otherwise put one.
 *
 * Every desktop platform needs somewhere to pick the window up by. On Windows and Linux this draws
 * minimise, maximise and close itself, at the far right. macOS draws its traffic lights over the top
 * left, and there the strip is the height of the band the lights sit in, and what it carries follows
 * on from them at the same pitch, so the row reads as one.
 *
 * At the top left, clear of the traffic lights, are back and forward through the window's history,
 * joined as one control, with an arrow dimmed where there is nowhere to go that way and the keys for
 * each named once the pointer rests on it. At the top right are the inbox, the question mark that
 * opens the Valence docs in the browser, and the update once there is one — a green arrow to fetch a
 * release that has been found, how far one being fetched has got, in words with a bar filling
 * beneath them, and the arrow again to try a failed one. Nothing else asks about a release: the
 * arrow is there for whoever wants it and costs nobody else anything. Where the window's own
 * controls are drawn, a rule stands between them and those.
 *
 * Everything that answers a press is marked `no-drag`, so a press reaches it rather than moving the
 * window — the rest of the strip is for picking the window up by. While something it opened is
 * showing, the whole strip answers instead: a press on a strip held for dragging never reaches the
 * page, so a click on the bar would leave the inbox open. It stays usable while a dialog is open,
 * and the inbox it opens with it, so going back, the window's controls and the rest still answer
 * rather than only closing the dialog.
 *
 * While a film plays it takes no room at all: the film runs to the top of the window, and this and
 * the window's controls come and go over it with the player's controls.
 *
 * @param update - Where an update has got to, or nothing where there is none.
 * @param onUpdate - Told to fetch the update and restart into it.
 * @param ways - Which ways the window's history goes, and how to go each, where it has one.
 * @param keys - The keys that go back and forward, for the arrows to name.
 * @param inbox - The inbox, where somebody is signed in to have one.
 * @param onHelp - Told to open the Valence docs.
 * @param frame - Minimise, maximise and close, where this draws them rather than the system.
 */
const WindowBar = ({
  update,
  onUpdate,
  ways,
  keys,
  inbox,
  onHelp,
  frame,
  adminSidebar,
}: WindowBarProps) => (
  <div
    data-slot="window-bar"
    data-over-dialogs
    className={cn(
      "fixed inset-x-0 top-0 z-[60] flex h-[var(--valence-window-bar-height)] items-center justify-between border-b border-line bg-[color-mix(in_oklab,var(--color-raised)_88%,var(--color-surface))] ps-[var(--valence-window-bar-lead)] text-text [-webkit-app-region:drag] has-[[data-state=open]]:[-webkit-app-region:no-drag]",
      frame === undefined ? "pe-[var(--valence-window-bar-clearance)]" : null,
    )}
  >
    <div className="flex items-center gap-1 [-webkit-app-region:no-drag]">
      {ways === undefined ? null : (
        <HistoryArrows
          canGoBack={ways.canGoBack}
          canGoForward={ways.canGoForward}
          onBack={ways.back}
          onForward={ways.forward}
          backLabel={t("common.goBack")}
          forwardLabel={t("screens.windowBar.goForward")}
          {...(keys === undefined ? {} : { backKeys: keys.back, forwardKeys: keys.forward })}
          className="[-webkit-app-region:no-drag]"
        />
      )}

      {adminSidebar === undefined || adminSidebar === null ? null : (
        <SidebarToggle
          isOpen={adminSidebar.isOpen}
          label={adminSidebar.label}
          onToggle={adminSidebar.onToggle}
        />
      )}
    </div>

    <div className="flex items-center gap-1 self-stretch [-webkit-app-region:no-drag]">
      {inbox === undefined ? null : <NotificationBell {...inbox} isInTheWindowBar />}

      {onHelp === undefined ? null : (
        <Button
          variant="ghost"
          size="xs"
          icon={CircleQuestion}
          label={t("common.help")}
          onClick={onHelp}
        />
      )}

      {update === undefined || update.kind === "none" ? null : update.kind === "downloading" ? (
        <div role="status" className="flex min-w-[5.75rem] flex-col gap-1 px-1">
          <span className="text-[0.6875rem] uppercase leading-none tracking-wide tabular-nums opacity-70">
            {t("screens.windowBar.updatingPercent", { percent: update.percent.toString() })}
          </span>

          <Progress
            label={t("screens.windowBar.updatingPercent", { percent: update.percent.toString() })}
            value={update.percent}
            full
            thin
          />
        </div>
      ) : (
        <Button
          variant="ghost"
          size="xs"
          icon={Download}
          label={
            update.kind === "failed"
              ? t("screens.windowBar.retryUpdate")
              : t("common.updateToVersion", { version: update.version })
          }
          onClick={onUpdate}
          className={update.kind === "failed" ? "text-error" : "text-success"}
        />
      )}

      {frame === undefined ? null : (
        <WindowControls
          isMaximised={frame.isMaximised}
          onMinimise={frame.minimise}
          onMaximise={frame.maximise}
          onClose={frame.close}
        />
      )}
    </div>
  </div>
);

WindowBar.displayName = "WindowBar";

export { WindowBar };
