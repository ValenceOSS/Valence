import { FRAME } from "@ValenceUI/tokens/FRAME";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as RadixDialog from "@radix-ui/react-dialog";
import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import { cn } from "@ValenceUI/cn";
import { usePortalContainer } from "@ValenceUI/usePortalContainer";
import { useRoomBeside } from "@ValenceUI/useRoomBeside";
import { coverPage } from "@ValenceUI/pageCover";
import { isOverDialogs } from "@ValenceUI/isOverDialogs";
import { companionContext } from "@ValenceUI/Dialog.companionContext";
import type { CompanionSlot } from "@ValenceUI/Dialog.companionContext";
import { DialogFootBlur } from "@ValenceUI/DialogFootBlur";
import { useHeldWhileClosing } from "@ValenceUI/Dialog.useHeldWhileClosing";
import { useSheetDrag } from "@ValenceUI/useSheetDrag";
import { Button } from "@ValenceUI/Button";
import { t } from "@ValenceI18n/t";
import type { DialogProps, DialogSize } from "@ValenceUI/Dialog.types";

const OVERLAY_MOTION = [
  "data-[state=open]:animate-in data-[state=open]:fade-in-0",
  "data-[state=closed]:animate-out data-[state=closed]:fade-out-0",
  "duration-[var(--duration-base)] ease-[var(--ease-out)]",
  "data-[state=closed]:duration-[var(--duration-leaving)] data-[state=closed]:ease-[var(--ease-in-out)]",
  "motion-reduce:duration-[var(--duration-instant)]",
].join(" ");

const CENTERED_MOTION = [
  "data-[state=open]:animate-in data-[state=closed]:animate-out",
  "data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0",
  "max-sm:data-[state=open]:slide-in-from-bottom-8 max-sm:data-[state=closed]:slide-out-to-bottom-8",
  "sm:data-[state=open]:zoom-in-95 sm:data-[state=closed]:zoom-out-95",
  "duration-[var(--duration-base)] ease-[var(--ease-out)]",
  "data-[state=closed]:duration-[var(--duration-leaving)] data-[state=closed]:ease-[var(--ease-in-out)]",
  "motion-reduce:duration-[var(--duration-instant)]",
].join(" ");

const RISING_MOTION = [
  "data-[state=open]:animate-in data-[state=closed]:animate-out",
  "data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0",
  "data-[state=open]:slide-in-from-bottom data-[state=closed]:slide-out-to-bottom",
  "data-[state=open]:duration-[var(--duration-slow)] ease-[var(--ease-drawer)]",
  "data-[state=closed]:duration-[var(--duration-base)] data-[state=closed]:ease-[var(--ease-drawer)]",
  "still:slide-in-from-bottom-0 still:slide-out-to-bottom-0",
].join(" ");

const PANEL_MOTION: Record<DialogSize, string> = {
  default: CENTERED_MOTION,
  stage: CENTERED_MOTION,
  sheet: RISING_MOTION,
  drawer: [
    "data-[state=open]:animate-in data-[state=closed]:animate-out",
    "data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0",
    "data-[state=open]:slide-in-from-bottom data-[state=closed]:slide-out-to-bottom",
    "duration-[var(--duration-base)] ease-[var(--ease-drawer)]",
    "data-[state=closed]:duration-[var(--duration-leaving)] data-[state=closed]:ease-[var(--ease-drawer)]",
    "motion-reduce:duration-[var(--duration-instant)]",
  ].join(" "),
};

const CENTERED_STANDING = [
  "fixed inset-x-0 top-0 bottom-0 z-50 text-text",
  "sm:inset-x-auto sm:inset-y-auto sm:top-1/2 sm:left-1/2 sm:max-h-[85vh]",
  "sm:-translate-x-1/2 sm:-translate-y-1/2",
  "outline-none",
].join(" ");

const STANDING: Record<DialogSize, string> = {
  default: CENTERED_STANDING,
  stage: CENTERED_STANDING,
  drawer: ["fixed inset-x-0 bottom-0 top-0 z-50 text-text", "sm:top-auto", "outline-none"].join(
    " ",
  ),
  sheet: [
    "fixed inset-x-2 top-3 bottom-0 z-50 text-text",
    "sm:inset-x-6 sm:top-[clamp(2.5rem,7vh,5rem)]",
    "outline-none",
  ].join(" "),
};

const SHELL = FRAME.shell;

const FACE = FRAME.face;

const PANEL = [
  "flex flex-col overflow-hidden rounded-none",
  SHELL,
  "sm:w-[min(48rem,92vw)] sm:rounded-2xl",
].join(" ");

const PLAIN_PANEL =
  "flex flex-col overflow-hidden rounded-none bg-[var(--color-surface-raised)] shadow-[var(--shadow-overlay)] sm:w-[min(48rem,92vw)] sm:rounded-2xl";

const PLAIN_FACE = "relative isolate flex min-h-0 flex-1 flex-col overflow-hidden";

const EDGED = "sm:p-2 sm:rounded-[calc((var(--radius-xl)+0.5625rem)*min(var(--radius-scale),1))]";

const ROW = [
  "flex flex-col gap-3 overflow-y-auto",
  "sm:flex-row sm:gap-0 sm:overflow-visible",
].join(" ");

const BESIDE = [
  "flex min-h-0 shrink-0 flex-col overflow-hidden rounded-none",
  SHELL,
  "sm:rounded-2xl",
].join(" ");

const BESIDE_WIDTH = "min(26rem, 40vw)";

const BESIDE_GAP = "1rem";

const BESIDE_FACE_WIDTH = `calc(${BESIDE_WIDTH} - 0.625rem)`;

const SIZE_CLASSES: Record<DialogSize, string> = {
  default: "",
  stage: cn(
    "h-full w-full max-w-none rounded-none p-0",
    "sm:h-[88vh] sm:max-h-[88vh] sm:w-[min(76rem,94vw)] sm:rounded-2xl",
  ),
  drawer: cn(
    "h-full w-full max-w-none rounded-none p-0",
    "sm:h-auto sm:w-full sm:min-h-[28rem] sm:max-h-[85vh]",
  ),
  sheet: "w-auto max-w-none p-0 sm:w-auto",
};

/**
 * The one place a dialog is written. Holds the panel, the overlay, the focus trap and the escape
 * handling, so a caller supplies only what is inside. Every dialog in Valence is this or composes it; a
 * raw dialog element elsewhere is lint-banned.
 *
 * The overlay sits at the same height as the panel rather than below it, so that what decides the
 * order of two open dialogs is which was opened last rather than which rule happens to be higher. An
 * overlay lower than the panel dimmed the page a second time and left the dialog it opened over
 * untouched — the one thing it was meant to put behind.
 *
 * It enters from the bottom on a phone and from its own centre on anything larger, because a sheet
 * is what a small screen expects and a panel is what a large one does. Both leave the way they
 * arrived, so dismissing reads as the reverse of opening rather than as a second, unrelated event.
 *
 * Leaving is eased differently to arriving, which is the difference between an animation that runs
 * and one that can be seen. `--ease-out` is deliberately front-loaded so that a thing arriving feels
 * immediate; measured on the way out it put the panel at half opacity three milliseconds in and at a
 * tenth of it after thirty, spending the rest of its time invisible. That reads as vanishing however
 * long the duration says it lasts. On `--ease-in-out` the panel holds its shape for the first third
 * and is half gone at fifty milliseconds, which is the same length of animation and a visible one.
 *
 * A dialog opened from inside a dialog stands beside it rather than over it, where anything within
 * asks for that. The panel and its companion are one row held at a fixed width, so the panel narrows
 * by exactly what the companion takes and neither is positioned by hand. The companion's face keeps
 * its full width while its column opens and closes, so what it holds is uncovered rather than
 * squeezed.
 *
 * What stands beside it is carried here rather than copied: this holds the column, and whatever
 * asked for it draws into that column from where it already lives. A copy would be taken once, and a
 * form that changed afterwards — a role granted, a name typed — would go on showing what it held
 * when it opened.
 *
 * Side by side needs a side: below the small breakpoint the two are stacked in the one sheet, since
 * a phone has no room to put anything next to anything. The width has to be asked for in script
 * rather than written as a class, because it is animated and an animated width is an inline style
 * that no breakpoint reaches — left as a fixed `min(26rem, 40vw)`, the stacked column is 156px of
 * sliver on a phone, which is the arrangement reading as broken rather than as narrow.
 *
 * What it holds is kept as it was when it last stood open, for as long as it takes to leave. A
 * caller that clears what it was showing the moment it closes would otherwise empty the panel a
 * beat before it fades, which reads as the dialog flinching rather than as it going.
 *
 * Opening puts focus on the panel rather than on the first control inside it. Landing on a control
 * draws a focus ring around whatever happens to be first — the favourite button, an icon — which
 * reads as though the dialog has already chosen something on the viewer's behalf. The panel takes
 * the focus instead, so the keyboard still works and nothing appears pre-selected.
 *
 * It follows the browser into fullscreen. A portal defaults to the body, which the browser paints
 * underneath the fullscreen element, so a dialog raised over the player would otherwise open where
 * nobody could see it.
 *
 * Chrome marked as staying over dialogs, such as the desktop's window bar, stays usable while one is
 * open: a press there reaches what was pressed rather than closing the dialog.
 *
 * Once it has finished arriving it is marked as arrived, so changing how much this device moves
 * while it is open does not play its arrival again.
 *
 * @param label - What the dialog is, read out on opening.
 * @param isOpen - Whether it is showing.
 * @param onClose - Told when it was dismissed, by the overlay, the escape key or a close button.
 * @param children - What the dialog holds, usually a title, some content and a footer.
 * @param size - How large it stands. A stage fills the screen on a phone and takes the same broad
 *   panel on anything larger. Its height is fixed rather than bounded, because a floor and a ceiling
 *   only agree when the content reaches one of them. A drawer fills the screen on a phone too, but
 *   stands at the foot of it rather than the centre on anything larger, and slides up rather than
 *   fading in — see `Drawer`, the component that composes this size. A sheet is one framed card
 *   the width of the screen risen from its foot, with a grabber that pulls it away.
 * @param isInstant - Whether it appears and goes at once rather than fading and growing, for a
 *   dialog opened from the keyboard many times a day, where any animation is only a delay.
 * @param edge - The colour its border runs through, for a dialog that takes on what it shows. Any
 *   value widens the frame, and nothing keeps it wide with the plain border until the colour is
 *   known, so the panel does not shift when the colour arrives.
 *   It also blurs what scrolls under the foot of the panel, into the colour where there is one,
 *   until there is nothing further to scroll to.
 * @param holdsOutsideClicks - Whether a click outside it, or Escape, leaves it open, for a dialog
 *   holding choices not yet saved, which a stray click or key would otherwise throw away.
 * @param isPlain - Whether it is one borderless surface rather than a face set in a frame.
 * @param className - Extra classes for the caller's own layout.
 */
const Dialog = ({
  label,
  isOpen,
  onClose,
  children,
  size = "default",
  isInstant = false,
  isPlain = false,
  edge,
  holdsOutsideClicks = false,
  className,
}: DialogProps) => {
  const portalContainer = usePortalContainer();
  const panelRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotionConfig();
  const hasRoomBeside = useRoomBeside();
  const shown = useHeldWhileClosing(children, isOpen);
  const [claimed, setClaimed] = useState<string[]>([]);
  const [column, setColumn] = useState<HTMLElement | null>(null);
  const [departures, setDepartures] = useState(0);
  const [hasArrived, setHasArrived] = useState(false);
  const [wasOpen, setWasOpen] = useState(isOpen);
  const pull = useSheetDrag(panelRef, onClose, prefersReducedMotion === true);

  if (wasOpen !== isOpen) {
    setWasOpen(isOpen);
    setHasArrived(false);
  }

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    return coverPage();
  }, [isOpen]);

  const claim = useCallback((id: string) => {
    setClaimed((standing) => (standing.includes(id) ? standing : [...standing, id]));
  }, []);

  const release = useCallback((id: string) => {
    setClaimed((standing) =>
      standing.includes(id) ? standing.filter((one) => one !== id) : standing,
    );
  }, []);

  const current = claimed.at(-1) ?? null;

  const holdColumn = useCallback((node: HTMLElement | null) => {
    setColumn((standing) => (node === null ? standing : node));
  }, []);

  useEffect(() => {
    if (current === null) {
      setColumn(null);
    }
  }, [current]);

  const slot = useMemo<CompanionSlot>(
    () => ({ claim, release, current, column, departures }),
    [claim, release, current, column, departures],
  );

  return (
    <RadixDialog.Root
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <RadixDialog.Portal
        {...(portalContainer === undefined ? {} : { container: portalContainer })}
      >
        <RadixDialog.Overlay
          data-slot="dialog-overlay"
          data-arrived={hasArrived ? "" : undefined}
          className={cn(
            "fixed inset-0 z-50 bg-shade/55 backdrop-blur-md opaque:bg-shade/90",
            isInstant ? "" : OVERLAY_MOTION,
          )}
        />

        <RadixDialog.Content
          ref={panelRef}
          tabIndex={-1}
          aria-label={label}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            panelRef.current?.focus();
          }}
          onInteractOutside={(event) => {
            if (holdsOutsideClicks || isOverDialogs(event.target)) {
              event.preventDefault();
            }
          }}
          onEscapeKeyDown={(event) => {
            if (holdsOutsideClicks) {
              event.preventDefault();
            }
          }}
          data-slot="dialog-content"
          data-arrived={hasArrived ? "" : undefined}
          onAnimationEnd={(event) => {
            if (event.target === event.currentTarget && isOpen) {
              setHasArrived(true);
            }
          }}
          className={cn(
            STANDING[size],
            "sm:w-[min(48rem,92vw)]",
            ROW,
            isInstant ? "" : PANEL_MOTION[size],
            SIZE_CLASSES[size],
            className,
          )}
        >
          <companionContext.Provider value={slot}>
            <div
              className={cn(
                isPlain ? PLAIN_PANEL : PANEL,
                "min-h-0 min-w-0 flex-1 sm:w-auto",
                size === "drawer" ? "sm:rounded-b-none sm:rounded-t-2xl" : "",
                size === "sheet" ? FRAME.risingShell : "",
                edge === undefined ? "" : EDGED,
              )}
              {...(edge === undefined || edge === null
                ? {}
                : {
                    style: {
                      borderColor: "transparent",
                      background: `linear-gradient(var(--frame-card), var(--frame-card)) padding-box, linear-gradient(to bottom, color-mix(in oklab, ${edge} 88%, white), ${edge} 60%, color-mix(in oklab, ${edge} 50%, transparent)) border-box`,
                    },
                  })}
            >
              <div
                className={cn(
                  isPlain ? PLAIN_FACE : FACE,
                  size === "drawer" ? "sm:rounded-b-none sm:rounded-t-xl" : "",
                  size === "sheet" ? FRAME.risingFace : "",
                )}
              >
                {size === "sheet" ? (
                  <div className="absolute inset-x-0 top-0 z-20 flex justify-center pt-1.5">
                    <Button
                      variant="bare"
                      size="none"
                      label={t("common.close")}
                      hasTooltip={false}
                      {...pull}
                      className="group/grabber flex h-5 w-24 cursor-grab touch-none items-center justify-center active:cursor-grabbing"
                    >
                      <span
                        aria-hidden
                        className="h-1.5 w-12 rounded-full bg-text/25 transition-[background-color] duration-150 ease-[var(--ease-out)] [@media(hover:hover)_and_(pointer:fine)]:group-hover/grabber:bg-text/50"
                      />
                    </Button>
                  </div>
                ) : null}
                {shown}
                {edge === undefined ? null : <DialogFootBlur colour={edge} />}
              </div>
            </div>

            <AnimatePresence
              initial={false}
              mode="wait"
              onExitComplete={() => {
                setDepartures((count) => count + 1);
              }}
            >
              {current === null ? null : (
                <motion.div
                  key={current}
                  data-slot="dialog-companion"
                  initial={{ width: hasRoomBeside ? 0 : "100%", marginLeft: 0, opacity: 0 }}
                  animate={{
                    width: hasRoomBeside ? BESIDE_WIDTH : "100%",
                    marginLeft: hasRoomBeside ? BESIDE_GAP : 0,
                    opacity: 1,
                  }}
                  exit={{ width: hasRoomBeside ? 0 : "100%", marginLeft: 0, opacity: 0 }}
                  transition={
                    prefersReducedMotion === true
                      ? { duration: 0 }
                      : { type: "spring", stiffness: 420, damping: 40 }
                  }
                  className={BESIDE}
                >
                  <div
                    ref={holdColumn}
                    className={cn(FACE, "shrink-0")}
                    style={{ width: hasRoomBeside ? BESIDE_FACE_WIDTH : "100%" }}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </companionContext.Provider>
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
};

Dialog.displayName = "Dialog";

export { Dialog };
