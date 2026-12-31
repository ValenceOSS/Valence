import { Button } from "@ValenceLabs/core/components/Button/Button";
import { cn } from "@ValenceLabs/core/functions/cn";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { RailCardProps } from "@ValenceLabs/core/components/RailCard/RailCard.types";
import { reduced } from "@ValenceLabs/core/animations/reduced";
import { RailCardClose } from "@ValenceLabs/core/components/RailCard/RailCardClose";
import { hasFinePointer } from "@ValenceLabs/core/functions/hasFinePointer";

const HOVER_DELAY_MS = 180;
const QUICK_DELAY_MS = 150;
const STILL_WARM_MS = 500;
const FRAME = 6;
const MARGIN = 12;
const GROWS_BY = 1.3;
const NARROWEST = 400;
const UNFOLDS_OVER_MS = 170;
const UNFOLDS_ALONG = "cubic-bezier(0.65, 0, 0.35, 1)";
const AT_REST = "inset(0px 0px 0px 0px round 18px)";
const PICTURE_ROUND = 12;
const PICTURE_AT_REST = `inset(0px 0px 0px 0px round ${PICTURE_ROUND}px)`;
const WIDE = 9 / 16;
const DETAILS_RISE = { duration: 160, delay: 60, easing: "cubic-bezier(0.32, 0.72, 0, 1)" };
const FRAME_WAITS_MS = 25;
const SHIFTS_OVER_MS = 180;
const FOLDS_OVER_MS = 150;
const FADES_AT = 0.85;
const LIFTS_OVER_MS = 200;
const SCROLL_SETTLES_MS = 160;
const CLOSE_GIVES_UP_AFTER_MS = 120;
const WAITS_ITS_TURN_MS = 60;
const SLACK = 1;
const OPENS_FROM_SHARE = 0.25;
const ROOM_FOR_THE_DETAILS = 176;
const RESTING = "[data-rest]";

const OPENED: {
  lastClosedAt: number;
  lastScrolledAt: number;
  isOpen: boolean;
  watching: boolean;
  owner: symbol | null;
} = {
  lastClosedAt: Number.NEGATIVE_INFINITY,
  lastScrolledAt: Number.NEGATIVE_INFINITY,
  isOpen: false,
  watching: false,
  owner: null,
};

type Spot = { left: number; top: number; width: number; picture: number };
type Anchor = Spot & { card: Spot };

/** Places the opened card centred over the one it grew from, larger by a third and a thin frame wider all round, its picture giving way on a screen too short for both it and the details. */
const placeOver = (rect: DOMRect, picture: number): Anchor => {
  const grown = Math.min(
    Math.max(rect.width * GROWS_BY, picture * GROWS_BY, NARROWEST),
    innerWidth - (MARGIN + FRAME) * 2,
  );
  const width = grown + FRAME * 2;
  const furthest = innerWidth - width - MARGIN;
  const tall = Math.max(
    Math.min(grown * WIDE, innerHeight - MARGIN * 2 - FRAME * 2 - ROOM_FOR_THE_DETAILS),
    0,
  );
  return {
    width,
    left: Math.min(
      Math.max(rect.left + rect.width / 2 - width / 2, MARGIN),
      Math.max(furthest, MARGIN),
    ),
    top: rect.top + Math.min((picture - tall) / 2, 0) - FRAME,
    picture: tall,
    card: { left: rect.left, top: rect.top, width: rect.width, picture },
  };
};

/** The clip that leaves only the resting card's picture showing inside the opened card's box. */
const clipAround = (card: DOMRectReadOnly, box: DOMRectReadOnly): string =>
  `inset(${card.top - box.top}px ${box.right - card.right}px ${Math.max(box.bottom - card.bottom, 0)}px ${card.left - box.left}px round 12px)`;

/** How far to move, shrink and crop the opened picture so that it lies exactly over the resting card's, a wide picture cropped to a poster at its middle rather than squeezed. */
const coverOnto = (
  card: DOMRectReadOnly,
  laid: DOMRectReadOnly,
  share = 1,
): { transform: string; clipPath: string } => {
  const fit = Math.max(card.width / laid.width, card.height / laid.height);
  const scale = 1 + (fit - 1) * share;
  const left = card.left + card.width / 2 - (laid.left + (laid.width * fit) / 2);
  const top = card.top + card.height / 2 - (laid.top + (laid.height * fit) / 2);
  const across = (Math.max(laid.width - card.width / fit, 0) / 2) * share;
  const down = (Math.max(laid.height - card.height / fit, 0) / 2) * share;
  const corner = PICTURE_ROUND * (1 + (1 / fit - 1) * share);
  return {
    transform: `translate(${left * share}px, ${top * share}px) scale(${scale})`,
    clipPath: `inset(${down}px ${across}px ${down}px ${across}px round ${corner}px)`,
  };
};

/** How much of a card can be seen inside the window and every box around it that clips, so a card mostly off the end of a row doesn't open. */
const shareInView = (element: HTMLElement): number => {
  const rect = element.getBoundingClientRect();
  let [left, top, right, bottom] = [
    Math.max(rect.left, 0),
    Math.max(rect.top, 0),
    Math.min(rect.right, innerWidth),
    Math.min(rect.bottom, innerHeight),
  ];
  for (let around = element.parentElement; around !== null; around = around.parentElement) {
    const style = getComputedStyle(around);
    if (style.overflowX === "visible" && style.overflowY === "visible") continue;
    const box = around.getBoundingClientRect();
    [left, top, right, bottom] = [
      Math.max(left, box.left),
      Math.max(top, box.top),
      Math.min(right, box.right),
      Math.min(bottom, box.bottom),
    ];
  }
  return (
    (Math.max(right - left, 0) * Math.max(bottom - top, 0)) / Math.max(rect.width * rect.height, 1)
  );
};

/** The row a card scrolls in, so a sideways swipe over its opened card still moves the row. */
const scrollerOf = (element: HTMLElement | null): HTMLElement | null => {
  for (
    let around = element?.parentElement ?? null;
    around !== null;
    around = around.parentElement
  ) {
    const { overflowX } = getComputedStyle(around);
    if ((overflowX === "auto" || overflowX === "scroll") && around.scrollWidth > around.clientWidth)
      return around;
  }
  return null;
};

const fitInside = (top: number, height: number): number =>
  Math.max(Math.min(top, innerHeight - height - MARGIN), MARGIN);

/** A card in a row that grows when a pointer rests on it: the resting card's picture opens out into a wide one with its details unfolding beneath, and folds back into the card when the pointer leaves. A keyboard, a finger or someone who asked for less motion keeps the resting card, which still opens the title. */
const RailCard = ({
  children,
  picture,
  pictureActions,
  preview,
  onPress,
  pressLabel,
  details,
  grows = true,
  className,
}: RailCardProps) => {
  const holderRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLSpanElement>(null);
  const pictureRef = useRef<HTMLDivElement>(null);
  const detailsRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const selfRef = useRef(Symbol("rail-card"));
  const closingRef = useRef(0);
  const isClosingRef = useRef(false);
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const [raised, setRaised] = useState(false);

  const close = useCallback(() => {
    OPENED.isOpen = false;
    OPENED.lastClosedAt = performance.now();
    const [panel, frame, picture, details, holder] = [
      panelRef.current,
      frameRef.current,
      pictureRef.current,
      detailsRef.current,
      holderRef.current,
    ];
    if (isClosingRef.current) return;
    if (panel === null || frame === null || picture === null || holder === null || reduced()) {
      setRaised(false);
      setAnchor(null);
      return;
    }
    isClosingRef.current = true;
    setRaised(false);
    const closing = closingRef.current + 1;
    closingRef.current = closing;
    for (const running of [panel, frame, picture, details]) {
      running?.getAnimations().forEach((animation) => {
        animation.commitStyles();
        animation.cancel();
      });
    }
    panel.style.setProperty("pointer-events", "none");
    const resting = (holder.querySelector(RESTING) ?? holder).getBoundingClientRect();
    const box = panel.getBoundingClientRect();
    const laid = new DOMRectReadOnly(
      box.left + picture.offsetLeft,
      box.top + picture.offsetTop,
      picture.offsetWidth,
      picture.offsetHeight,
    );
    const now = getComputedStyle(picture);
    const along = { duration: FOLDS_OVER_MS, easing: UNFOLDS_ALONG, fill: "forwards" } as const;
    const shown = Number(getComputedStyle(panel).opacity);
    const folding = [
      frame.animate(
        [{ clipPath: getComputedStyle(frame).clipPath }, { clipPath: clipAround(resting, box) }],
        along,
      ),
      picture.animate(
        [{ transform: now.transform, clipPath: now.clipPath }, coverOnto(resting, laid)],
        along,
      ),
      panel.animate([{ opacity: shown }, { opacity: shown, offset: FADES_AT }, { opacity: 0 }], {
        duration: FOLDS_OVER_MS,
        fill: "forwards",
      }),
      ...(details === null
        ? []
        : [
            details.animate([{ opacity: getComputedStyle(details).opacity }, { opacity: 0 }], {
              duration: 100,
              fill: "forwards",
            }),
          ]),
    ];
    const finish = () => {
      if (closingRef.current !== closing) return;
      closingRef.current += 1;
      isClosingRef.current = false;
      setAnchor(null);
    };
    setTimeout(finish, FOLDS_OVER_MS + CLOSE_GIVES_UP_AFTER_MS);
    void Promise.all(folding.map((animation) => animation.finished))
      .catch(() => undefined)
      .then(finish);
  }, []);

  useEffect(() => {
    const holder = holderRef.current;
    if (anchor === null || holder === null) return undefined;
    const scrolled = () => {
      const rect = holder.getBoundingClientRect();
      panelRef.current?.style.setProperty(
        "translate",
        `${rect.left - anchor.card.left}px ${rect.top - anchor.card.top}px`,
      );
      close();
    };
    const pressed = (event: KeyboardEvent) => {
      if (
        event.key === "Escape" &&
        !event.defaultPrevented &&
        document.querySelector(".dd-popup") === null
      ) {
        event.preventDefault();
        close();
      }
    };
    addEventListener("scroll", scrolled, { capture: true, passive: true });
    addEventListener("keydown", pressed);
    return () => {
      removeEventListener("scroll", scrolled, { capture: true });
      removeEventListener("keydown", pressed);
    };
  }, [anchor, close]);

  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (anchor === null || panel === null) return undefined;
    const place = () => {
      const top = fitInside(anchor.top, panel.offsetHeight);
      panel.style.setProperty("top", `${top}px`);
      return top;
    };
    const top = place();
    const [frame, picture, details] = [frameRef.current, pictureRef.current, detailsRef.current];
    if (!reduced() && frame !== null && picture !== null) {
      const card = new DOMRectReadOnly(
        anchor.card.left,
        anchor.card.top,
        anchor.card.width,
        anchor.card.picture,
      );
      const box = new DOMRectReadOnly(anchor.left, top, anchor.width, panel.offsetHeight);
      const laid = new DOMRectReadOnly(
        anchor.left + FRAME,
        top + FRAME,
        anchor.width - FRAME * 2,
        anchor.picture,
      );
      picture.animate(
        [
          coverOnto(card, laid),
          { transform: "translate(0px, 0px) scale(1)", clipPath: PICTURE_AT_REST },
        ],
        { duration: LIFTS_OVER_MS, easing: UNFOLDS_ALONG, fill: "forwards" },
      );
      frame.animate([{ clipPath: clipAround(card, box) }, { clipPath: AT_REST }], {
        duration: UNFOLDS_OVER_MS,
        delay: FRAME_WAITS_MS,
        easing: UNFOLDS_ALONG,
        fill: "backwards",
      });
    }
    details?.animate(
      reduced()
        ? [{ opacity: 0 }, { opacity: 1 }]
        : [
            { opacity: 0, transform: "translateY(6px)" },
            { opacity: 1, transform: "translateY(0px)" },
          ],
      reduced() ? { duration: 120, fill: "backwards" } : { ...DETAILS_RISE, fill: "backwards" },
    );
    let placedAt = top;
    const watcher = new ResizeObserver(() => {
      const was = placedAt;
      placedAt = place();
      if (!reduced() && Math.abs(was - placedAt) > SLACK) {
        panel.animate(
          [{ transform: `translateY(${was - placedAt}px)` }, { transform: "translateY(0px)" }],
          { duration: SHIFTS_OVER_MS, easing: UNFOLDS_ALONG, composite: "add" },
        );
      }
    });
    watcher.observe(panel);
    return () => watcher.disconnect();
  }, [anchor]);

  const open = useCallback(() => {
    const holder = holderRef.current;
    if (holder === null || !grows || !hasFinePointer() || shareInView(holder) < OPENS_FROM_SHARE)
      return true;
    if (
      isClosingRef.current ||
      performance.now() - OPENED.lastScrolledAt < SCROLL_SETTLES_MS ||
      (OPENED.owner !== null && OPENED.owner !== selfRef.current)
    )
      return !holder.matches(":hover");
    if (panelRef.current !== null) return true;
    OPENED.owner = selfRef.current;
    OPENED.isOpen = true;
    setRaised(true);
    const rect = holder.getBoundingClientRect();
    setAnchor(
      placeOver(rect, holder.querySelector(RESTING)?.getBoundingClientRect().height ?? rect.height),
    );
    return true;
  }, [grows]);

  useEffect(() => {
    if (anchor === null && OPENED.owner === selfRef.current) OPENED.owner = null;
  }, [anchor]);

  useEffect(() => {
    if (OPENED.watching) return;
    OPENED.watching = true;
    addEventListener(
      "scroll",
      () => {
        OPENED.lastScrolledAt = performance.now();
      },
      { capture: true, passive: true },
    );
  }, []);

  const cancel = useCallback(() => {
    if (timerRef.current !== null) clearTimeout(timerRef.current);
    timerRef.current = null;
  }, []);

  useEffect(
    () => () => {
      cancel();
      if (OPENED.owner === selfRef.current) {
        OPENED.owner = null;
        OPENED.isOpen = false;
        OPENED.lastClosedAt = performance.now();
      }
    },
    [cancel],
  );

  const waitForRest = useCallback(() => {
    cancel();
    const tryOpening = () => {
      timerRef.current = open() ? null : setTimeout(tryOpening, WAITS_ITS_TURN_MS);
    };
    timerRef.current = setTimeout(
      tryOpening,
      OPENED.isOpen || performance.now() - OPENED.lastClosedAt < STILL_WARM_MS
        ? QUICK_DELAY_MS
        : HOVER_DELAY_MS,
    );
  }, [cancel, open]);

  const leave = () => {
    if (document.querySelector(".dd-popup") === null) {
      close();
      return;
    }
    const after = () => {
      if (document.querySelector(".dd-popup") !== null) return;
      removeEventListener("pointermove", after);
      if (panelRef.current?.matches(":hover") !== true) close();
    };
    addEventListener("pointermove", after);
  };

  return (
    <div
      ref={holderRef}
      className={cn("relative", className)}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") waitForRest();
      }}
      onPointerMove={(event) => {
        if (event.pointerType === "mouse" && timerRef.current !== null && anchor === null)
          waitForRest();
      }}
      onPointerLeave={cancel}
    >
      {children}
      {anchor === null
        ? null
        : createPortal(
            <>
              <div
                aria-hidden="true"
                className="pointer-events-none fixed inset-0 z-39 bg-(--rail-card-scrim) opacity-0 [backdrop-filter:blur(1.5px)] [transition:opacity_0.2s_var(--ease-out)] data-raised:opacity-100 starting:data-raised:opacity-0 motion-reduce:[backdrop-filter:none]"
                data-raised={raised || undefined}
              />
              <div
                ref={panelRef}
                className="v-rail-card fixed z-40 flex max-h-[calc(100svh-24px)] flex-col p-1.5 font-sans text-text"
                style={{ left: anchor.left, top: anchor.top, width: anchor.width }}
                onPointerLeave={leave}
                onWheel={(event) => {
                  if (Math.abs(event.deltaX) > Math.abs(event.deltaY))
                    scrollerOf(holderRef.current)?.scrollBy({ left: event.deltaX });
                }}
              >
                <span
                  ref={frameRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-[18px] bg-(--color-raised) [box-shadow:var(--rail-card-shadow)]"
                  style={{ clipPath: AT_REST }}
                />
                {onPress === undefined ? null : (
                  <Button
                    variant="plain"
                    morph={false}
                    tooltip={false}
                    aria-label={pressLabel}
                    onClick={onPress}
                    className="absolute inset-0 z-0 h-auto rounded-[18px] p-0"
                  />
                )}
                <div
                  ref={pictureRef}
                  data-pressable={onPress === undefined ? undefined : ""}
                  className="relative w-full data-pressable:pointer-events-none data-pressable:[&_:is(button,a)]:pointer-events-auto shrink-0 overflow-hidden rounded-[12px] bg-(--color-void) [box-shadow:var(--rail-card-picture-shadow)] [transform-origin:top_left] [color-scheme:dark] will-change-transform [&>img]:absolute [&>img]:inset-0 [&>img]:size-full [&>img]:object-cover"
                  style={{ height: anchor.picture, clipPath: PICTURE_AT_REST }}
                >
                  <img src={picture} alt="" />
                  {preview}
                  {pictureActions === undefined ? null : (
                    <span className="absolute [inset-block-end:10px] [inset-inline-end:10px]">
                      {pictureActions}
                    </span>
                  )}
                </div>
                <div
                  ref={detailsRef}
                  data-pressable={onPress === undefined ? undefined : ""}
                  className="relative flex data-pressable:pointer-events-none data-pressable:[&_:is(button,a)]:pointer-events-auto min-h-0 flex-1 flex-col overflow-hidden [&_.mx-preview]:[padding:16px_10px_10px]! [&_.mx-preview-actions>.v-btn:first-child]:flex-[1_0_auto]!"
                >
                  <RailCardClose.Provider value={close}>{details}</RailCardClose.Provider>
                </div>
              </div>
            </>,
            document.body,
          )}
    </div>
  );
};
RailCard.displayName = "RailCard";

export { RailCard };
