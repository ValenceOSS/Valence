import { ArrowLeft, ArrowRight } from "@keyline-icons/react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { cn } from "@ValenceLabs/core/functions/cn";
import { GuideChannelCell } from "@ValenceLabs/core/components/ProgrammeGuide/components/GuideChannelCell/GuideChannelCell";
import { GuideProgrammeBlock } from "@ValenceLabs/core/components/ProgrammeGuide/components/GuideProgrammeBlock/GuideProgrammeBlock";
import { alongTheGuide } from "@ValenceLabs/core/components/ProgrammeGuide/alongTheGuide";
import { GUIDE_SIZES } from "@ValenceLabs/core/components/ProgrammeGuide/GUIDE_SIZES";
import { minutesLeft } from "@ValenceLabs/core/components/ProgrammeGuide/minutesLeft";
import type {
  GuideProgramme,
  ProgrammeGuideProps,
} from "@ValenceLabs/core/components/ProgrammeGuide/ProgrammeGuide.types";

/**
 * A clock time the reader's own way, such as 19:30.
 *
 * @param at - The moment, in milliseconds.
 * @returns The time.
 */
const clockTime = (at: number): string =>
  new Date(at).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });

/**
 * A television's programme guide: the channels down the side as their logos, or their names where
 * they have none, held in place as the hours scroll past; the times along the top, held in place
 * as the channels scroll; and the programmes as tiles along each row, pressed to watch the
 * channel. A line, with the time at its head, runs through every row at the time now. What is
 * playing is filled in the accent colour with how far through it is; every programme says when it
 * is on, what is on now how long is left too, and what has finished is dimmed. It opens a little
 * before now, and only the rows in view, and a few either side, are drawn, so thousands of
 * channels open as quickly as ten.
 *
 * @param label - What the guide is, read out for it.
 * @param channels - The channels, in order.
 * @param programmes - What is on them.
 * @param from - The start of the hours shown, in milliseconds.
 * @param until - The end of the hours shown, in milliseconds.
 * @param now - The time now, in milliseconds.
 * @param playingId - The channel playing, if any.
 * @param onChoose - Told which channel to watch.
 * @param timeOf - How a clock time is written.
 * @param timeLeftLabel - How the time left of what is on is said.
 * @param watchLabel - What pressing a channel is read out as.
 * @param noGuideLabel - What a channel the guide knows nothing of says.
 * @param nowLabel - The button that scrolls back to now, shown at the ruler's end, pointing the
 *   way, once now is out of view.
 * @param empty - What shows under the ruler when there are no channels, such as why.
 * @param inViewId - The channel kept in view: its row is brought to the middle as the guide opens,
 *   and scrolled to when it changes, unless it can already be seen.
 * @param corner - What sits in the corner above the channels, such as ways to find and narrow them.
 * @param className - Extra classes for the caller's own layout, such as its height.
 */
const ProgrammeGuide = ({
  label,
  channels,
  programmes,
  from,
  until,
  now,
  playingId = null,
  onChoose,
  timeOf = clockTime,
  timeLeftLabel = (minutes) => `${minutes.toString()} min left`,
  watchLabel = (name) => `Watch ${name}`,
  noGuideLabel = "Live · no guide",
  nowLabel = "Now",
  corner,
  empty,
  inViewId,
  className,
}: ProgrammeGuideProps) => {
  const scroller = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ top: 0, left: 0, height: 800, width: 1200 });
  const along = (at: number) => alongTheGuide(at, from, until);
  const hours = along(until);
  const isNowShown = now >= from && now <= until;
  const slots = Array.from(
    { length: Math.ceil((until - from) / GUIDE_SIZES.slot) },
    (_, index) => from + index * GUIDE_SIZES.slot,
  );
  const byChannel = new Map<string, GuideProgramme[]>();

  for (const programme of programmes) {
    byChannel.set(programme.channelId, [...(byChannel.get(programme.channelId) ?? []), programme]);
  }

  const first = Math.max(Math.floor(view.top / GUIDE_SIZES.row) - GUIDE_SIZES.rowsBeyond, 0);
  const last = Math.min(
    Math.ceil((view.top + view.height) / GUIDE_SIZES.row) + GUIDE_SIZES.rowsBeyond,
    channels.length,
  );
  const backToNow = (behavior: ScrollBehavior) => {
    scroller.current?.scrollTo({
      left: Math.max(along(now - GUIDE_SIZES.looksBack), 0),
      behavior,
    });
  };

  useEffect(() => {
    const element = scroller.current;

    if (element === null) {
      return;
    }

    element.scrollLeft = Math.max(along(now - GUIDE_SIZES.looksBack), 0);
    setView({
      top: element.scrollTop,
      left: element.scrollLeft,
      height: element.clientHeight || 800,
      width: element.clientWidth || 1200,
    });
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- placed once, as the guide opens; the viewer scrolls it from there
  }, []);

  const column = GUIDE_SIZES.inset + GUIDE_SIZES.channel + GUIDE_SIZES.gap;
  const nowAt = along(now);
  const hasSettled = useRef(false);
  const isNowBehind = nowAt < view.left;
  const isNowAhead = nowAt > view.left + view.width - column;
  const isMarkShown = isNowShown && nowAt - view.left >= GUIDE_SIZES.slotRoom / 2;
  useEffect(() => {
    const element = scroller.current;
    const index = channels.findIndex((channel) => channel.id === inViewId);

    if (element === null || index === -1) {
      return;
    }

    const top = GUIDE_SIZES.ruler + index * GUIDE_SIZES.row;
    const height = element.clientHeight || 800;
    const isSeen =
      top >= element.scrollTop + GUIDE_SIZES.ruler &&
      top + GUIDE_SIZES.row <= element.scrollTop + height;

    if (hasSettled.current && isSeen) {
      return;
    }

    element.scrollTo({
      top: Math.max(top - (height + GUIDE_SIZES.ruler - GUIDE_SIZES.row) / 2, 0),
      behavior: hasSettled.current ? "smooth" : "instant",
    });
    hasSettled.current = true;
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- follows the channel kept in view, not every redraw of the list
  }, [inViewId]);

  const rowTop = (index: number) => GUIDE_SIZES.ruler + index * GUIDE_SIZES.row;
  const nowLine = isNowShown ? (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-y-0 z-10 w-0.5 -translate-x-1/2 bg-primary [transition:left_1s_linear] motion-reduce:transition-none"
      style={{ left: `${along(now).toString()}px` }}
    />
  ) : null;

  return (
    <div
      className={cn(
        "v-programme-guide @container relative isolate flex min-h-0 flex-col overflow-hidden bg-raised [--guide-bg:var(--color-raised)]",
        className,
      )}
    >
      <div
        ref={scroller}
        role="region"
        aria-label={label}
        tabIndex={-1}
        onScroll={(event) => {
          setView({
            top: event.currentTarget.scrollTop,
            left: event.currentTarget.scrollLeft,
            height: event.currentTarget.clientHeight || 800,
            width: event.currentTarget.clientWidth || 1200,
          });
        }}
        className="relative min-h-0 flex-1 overflow-auto overscroll-contain [scrollbar-width:thin]"
      >
        <div
          className="relative"
          style={{
            width: `${(column + hours + GUIDE_SIZES.inset).toString()}px`,
            height: `${(rowTop(channels.length) + GUIDE_SIZES.inset).toString()}px`,
          }}
        >
          <div
            className="sticky top-0 z-30 flex bg-(--guide-bg) text-xs font-medium text-muted"
            style={{ height: `${GUIDE_SIZES.ruler.toString()}px` }}
          >
            <div
              className="sticky start-0 z-20 flex shrink-0 items-center bg-(--guide-bg)"
              style={{
                width: `${column.toString()}px`,
                paddingInlineStart: `${GUIDE_SIZES.inset.toString()}px`,
              }}
            >
              {corner}
            </div>
            <div
              className="relative z-0 h-full shrink-0"
              style={{ width: `${hours.toString()}px` }}
            >
              {slots.map((slot) => (
                <span
                  key={slot}
                  data-under={
                    along(slot) < view.left + GUIDE_SIZES.slotRoom ||
                    (isMarkShown && Math.abs(along(slot) - nowAt) < GUIDE_SIZES.slotRoom)
                      ? ""
                      : undefined
                  }
                  className="absolute inset-y-0 flex items-center gap-2 tabular-nums [transition:opacity_0.15s_ease] data-under:opacity-0 motion-reduce:transition-none"
                  style={{ left: `${along(slot).toString()}px` }}
                >
                  <span aria-hidden="true" className="h-3 w-px bg-border" />
                  {timeOf(slot)}
                </span>
              ))}
              {isMarkShown ? (
                <>
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 bottom-0 z-10 w-0.5 -translate-x-1/2 bg-primary [transition:left_1s_linear] motion-reduce:transition-none"
                    style={{ left: `${along(now).toString()}px` }}
                  />
                  <span
                    aria-hidden="true"
                    className="absolute top-1/2 z-10 -translate-1/2 rounded-[calc(20px*var(--round))] bg-primary px-2 py-1 text-[11px] leading-none font-semibold text-on-primary tabular-nums [box-shadow:var(--segment-mark-shadow)] [transition:left_1s_linear] motion-reduce:transition-none"
                    style={{ left: `${along(now).toString()}px` }}
                  >
                    {timeOf(now)}
                  </span>
                </>
              ) : null}
            </div>
          </div>

          {channels.slice(first, last).map((channel, offset) => {
            const index = first + offset;
            const isPlaying = channel.id === playingId;
            const shown = byChannel.get(channel.id) ?? [];

            return (
              <div
                key={channel.id}
                role="group"
                aria-label={channel.name}
                className="absolute inset-x-0 flex"
                style={{
                  top: `${rowTop(index).toString()}px`,
                  height: `${GUIDE_SIZES.row.toString()}px`,
                }}
              >
                <div
                  className="sticky start-0 z-20 shrink-0 bg-(--guide-bg)"
                  style={{
                    width: `${column.toString()}px`,
                    paddingInlineStart: `${GUIDE_SIZES.inset.toString()}px`,
                    paddingInlineEnd: `${GUIDE_SIZES.gap.toString()}px`,
                    paddingBottom: `${GUIDE_SIZES.gap.toString()}px`,
                  }}
                >
                  <GuideChannelCell
                    channel={channel}
                    isPlaying={isPlaying}
                    label={watchLabel(channel.name)}
                    onPress={() => {
                      onChoose(channel.id);
                    }}
                  />
                </div>
                <div
                  className="relative z-0 h-full shrink-0"
                  style={{ width: `${hours.toString()}px` }}
                >
                  <div
                    className="absolute inset-x-0 top-0"
                    style={{ height: `${(GUIDE_SIZES.row - GUIDE_SIZES.gap).toString()}px` }}
                  >
                    {shown.length === 0 ? (
                      <GuideProgrammeBlock
                        programme={null}
                        left={along(isNowShown ? now : from)}
                        width={Math.max(hours - along(isNowShown ? now : from), 0)}
                        now={now}
                        isPlaying={isPlaying}
                        meta=""
                        label={noGuideLabel}
                        onPress={() => {
                          onChoose(channel.id);
                        }}
                      />
                    ) : (
                      shown.map((programme) => {
                        const isOn = programme.startsAt <= now && now < programme.endsAt;
                        const when = `${timeOf(programme.startsAt)} – ${timeOf(programme.endsAt)}`;

                        return (
                          <GuideProgrammeBlock
                            key={programme.id}
                            programme={programme}
                            left={along(programme.startsAt)}
                            width={Math.max(
                              along(programme.endsAt) - along(programme.startsAt) - GUIDE_SIZES.gap,
                              0,
                            )}
                            now={now}
                            isPlaying={isPlaying && isOn}
                            meta={
                              isOn
                                ? `${when} · ${timeLeftLabel(minutesLeft(now, programme.endsAt))}`
                                : when
                            }
                            label={programme.title}
                            onPress={() => {
                              onChoose(channel.id);
                            }}
                          />
                        );
                      })
                    )}
                  </div>
                  {nowLine}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      {channels.length === 0 && empty !== undefined && empty !== null ? (
        <div
          className="absolute inset-x-0 bottom-0 flex items-center justify-center overflow-y-auto p-6"
          style={{ top: `${GUIDE_SIZES.ruler.toString()}px` }}
        >
          {empty}
        </div>
      ) : null}
      {isNowShown && (isNowBehind || isNowAhead) ? (
        <span
          className="absolute end-3 z-40 flex -translate-y-1/2 rounded-full [box-shadow:var(--segment-mark-shadow)]"
          style={{ top: `${(GUIDE_SIZES.ruler / 2).toString()}px` }}
        >
          <Button
            variant="secondary"
            size="xs"
            shape="pill"
            icon={isNowBehind ? ArrowLeft : ArrowRight}
            morph={false}
            onClick={() => {
              backToNow("smooth");
            }}
          >
            {nowLabel}
          </Button>
        </span>
      ) : null}
    </div>
  );
};
ProgrammeGuide.displayName = "ProgrammeGuide";

export { ProgrammeGuide };
