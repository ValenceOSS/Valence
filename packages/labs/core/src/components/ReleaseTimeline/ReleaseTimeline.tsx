import { CalendarDays } from "@keyline-icons/react";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Calendar } from "@ValenceLabs/core/components/Calendar/Calendar";
import { Popover } from "@ValenceLabs/core/components/Popover/Popover";
import { Toggle } from "@ValenceLabs/core/components/Toggle/Toggle";
import { ToggleGroup } from "@ValenceLabs/core/components/ToggleGroup/ToggleGroup";
import { TimelineBar } from "@ValenceLabs/core/components/ReleaseTimeline/components/TimelineBar/TimelineBar";
import { TimelineShowCell } from "@ValenceLabs/core/components/ReleaseTimeline/components/TimelineShowCell/TimelineShowCell";
import { cn } from "@ValenceLabs/core/functions/cn";
import { dayPartsOf } from "@ValenceLabs/core/components/ReleaseTimeline/dayPartsOf";
import { dateOfDay } from "@ValenceLabs/core/components/ReleaseTimeline/dateOfDay";
import { dayOfDate } from "@ValenceLabs/core/components/ReleaseTimeline/dayOfDate";
import { daysBetween } from "@ValenceLabs/core/components/ReleaseTimeline/daysBetween";
import { rowsInView } from "@ValenceLabs/core/components/ReleaseTimeline/rowsInView";
import { TIMELINE_SIZES } from "@ValenceLabs/core/components/ReleaseTimeline/TIMELINE_SIZES";
import type {
  ReleaseTimelineProps,
  TimelineScale,
} from "@ValenceLabs/core/components/ReleaseTimeline/ReleaseTimeline.types";

/**
 * What comes out when, as a timeline: the shows down the side, held in place as the days scroll
 * past; the months and days along the top, held as the shows scroll; and each show's run as a bar
 * from its first release to its last, tinted by where it stands, with a dot on every day something
 * comes out, filled once it is out. A line runs down every row at today, and a run that is over is
 * dimmed. It opens a few days before today, and a bar in its corner turns back to today and shows
 * the days a week or a month at a glance. Only the rows in view, and a few either side, are drawn,
 * so a library of thousands opens as quickly as ten.
 *
 * @param label - What the timeline is, read out for it.
 * @param rows - The shows, in order, each with what comes out of it.
 * @param from - The first day shown, as YYYY-MM-DD.
 * @param until - The last day shown, as YYYY-MM-DD.
 * @param today - Today, as YYYY-MM-DD.
 * @param onOpen - Told which show was pressed.
 * @param defaultScale - Whether it opens a week or a month at a glance.
 * @param todayLabel - The button that turns back to today.
 * @param scaleLabel - What the choice of scale is read out as.
 * @param weeksLabel - The choice of a week at a glance.
 * @param monthsLabel - The choice of a month at a glance.
 * @param locale - Whose way to write the days, or the reader's own.
 * @param corner - What sits at the end of the corner above the shows, such as buttons narrowing them.
 * @param focus - The day it opens at, and turns to whenever it changes; today unless said.
 * @param onPick - Told the day picked from its calendar, or today when turned back to it.
 * @param pickLabel - What its calendar button is called.
 * @param className - Extra classes for the caller's own layout, such as its height.
 */
const ReleaseTimeline = ({
  label,
  rows,
  from,
  until,
  today,
  onOpen,
  defaultScale = "weeks",
  focus,
  onPick,
  todayLabel = "Today",
  pickLabel = "Go to a date",
  scaleLabel = "Scale",
  weeksLabel = "Weeks",
  monthsLabel = "Months",
  locale,
  corner,
  className,
}: ReleaseTimelineProps) => {
  const scroller = useRef<HTMLDivElement>(null);
  const kept = useRef<number | null>(null);
  const [scale, setScale] = useState<TimelineScale>(defaultScale);
  const [picking, setPicking] = useState(false);
  const [band, setBand] = useState({ first: 0, last: 0 });
  const { days, parts, indexOf, monthStarts } = useMemo(() => {
    const between = daysBetween(from, until);

    return {
      days: between,
      parts: dayPartsOf(between, locale),
      indexOf: new Map(between.map((date, index) => [date, index])),
      monthStarts: between.flatMap((date, index) =>
        index === 0 || date.endsWith("-01") ? [index] : [],
      ),
    };
  }, [from, until, locale]);
  const runs = useMemo(
    () =>
      rows.map((row) => {
        const shown = row.releases.flatMap((release) => {
          const at = indexOf.get(release.date);

          return at === undefined ? [] : [{ id: release.id, at, isOut: release.date <= today }];
        });

        return {
          row,
          shown,
          start: Math.min(...shown.map((release) => release.at)),
          end: Math.max(...shown.map((release) => release.at)),
          isOver: row.releases.every((release) => release.date < today),
          label: [
            row.title,
            row.releases
              .flatMap((release) => {
                const at = indexOf.get(release.date);

                return at === undefined
                  ? []
                  : [`${release.label}, ${parts[at]?.whole ?? release.date}`];
              })
              .join("; "),
          ].join(": "),
        };
      }),
    [rows, indexOf, parts, today],
  );
  const dayWidth = TIMELINE_SIZES.day[scale];
  const ruler = TIMELINE_SIZES.months + TIMELINE_SIZES.days;
  const todayAt = indexOf.get(today);
  const first = Math.min(band.first, rows.length);
  const last = Math.min(band.last, rows.length);
  const follow = (element: HTMLDivElement) => {
    const next = rowsInView(
      element.scrollTop,
      element.clientHeight || 800,
      Number.MAX_SAFE_INTEGER,
    );

    setBand((now) => (now.first === next.first && now.last === next.last ? now : next));
  };
  const scaleBar = (
    <div className="flex items-center gap-1.5">
      <Button
        variant="ghost"
        size="xs"
        morph={false}
        onClick={() => {
          turnTo(today);
        }}
      >
        {todayLabel}
      </Button>
      <ToggleGroup
        label={scaleLabel}
        size="xs"
        value={scale}
        onValueChange={(next) => {
          if (next === "weeks" || next === "months") {
            kept.current = (scroller.current?.scrollLeft ?? 0) / dayWidth;
            setScale(next);
          }
        }}
      >
        <Toggle value="weeks">{weeksLabel}</Toggle>
        <Toggle value="months">{monthsLabel}</Toggle>
      </ToggleGroup>
    </div>
  );
  const leftOf = (date: string) =>
    Math.max(((indexOf.get(date) ?? todayAt ?? 0) - TIMELINE_SIZES.looksBack[scale]) * dayWidth, 0);
  const aimedAt = focus ?? today;
  const turnTo = (date: string) => {
    if (indexOf.has(date)) {
      scroller.current?.scrollTo({ left: leftOf(date), behavior: "smooth" });
    }

    onPick?.(date);
  };
  const picker = (
    <Popover
      open={picking}
      onOpenChange={setPicking}
      label={pickLabel}
      align="end"
      className="[&_.v-popover-body]:p-1.5"
      trigger={
        <Button
          variant="ghost"
          size="xs"
          shape="pill"
          morph={false}
          icon={CalendarDays}
          label={pickLabel}
        />
      }
    >
      <Calendar
        label={pickLabel}
        locale={locale}
        defaultValue={dateOfDay(aimedAt)}
        pickers
        onValueChange={(date) => {
          setPicking(false);
          turnTo(dayOfDate(date));
        }}
      />
    </Popover>
  );
  const placed = useRef(from);

  useLayoutEffect(() => {
    const element = scroller.current;

    if (element === null) {
      return;
    }

    element.scrollLeft = kept.current === null ? leftOf(aimedAt) : kept.current * dayWidth;

    follow(element);
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- placed as it opens and as the scale changes; the viewer scrolls it from there
  }, [scale]);

  useLayoutEffect(() => {
    if (placed.current === from || scroller.current === null) {
      return;
    }

    placed.current = from;
    scroller.current.scrollLeft = leftOf(aimedAt);
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- turned to its focus only when the days it spans move
  }, [from]);

  return (
    <div
      className={cn(
        "v-release-timeline relative isolate flex min-h-0 flex-col overflow-hidden bg-raised [--timeline-bg:var(--color-raised)]",
        className,
      )}
    >
      <div
        ref={scroller}
        role="region"
        aria-label={label}
        tabIndex={-1}
        onScroll={(event) => {
          follow(event.currentTarget);
        }}
        className="relative min-h-0 flex-1 overflow-auto overscroll-contain [scrollbar-width:thin]"
      >
        <div
          className="relative grid min-h-full grid-cols-1 grid-rows-1"
          style={{
            width: `${(TIMELINE_SIZES.side + days.length * dayWidth).toString()}px`,
            height: `${(ruler + rows.length * TIMELINE_SIZES.row + TIMELINE_SIZES.inset).toString()}px`,
          }}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 z-0"
            style={{
              left: `${TIMELINE_SIZES.side.toString()}px`,
              width: `${(days.length * dayWidth).toString()}px`,
            }}
          >
            {scale === "weeks"
              ? parts.map((day, index) =>
                  day.isWeekend ? (
                    <span
                      key={days[index]}
                      className="absolute inset-y-0 bg-text/[0.025]"
                      style={{
                        left: `${(index * dayWidth).toString()}px`,
                        width: `${dayWidth.toString()}px`,
                      }}
                    />
                  ) : null,
                )
              : null}
            {monthStarts.map((index) =>
              index === 0 ? null : (
                <span
                  key={days[index]}
                  className="absolute inset-y-0 w-px bg-border"
                  style={{ left: `${(index * dayWidth).toString()}px` }}
                />
              ),
            )}
            {todayAt === undefined ? null : (
              <>
                <span
                  className="absolute inset-y-0 bg-text/[0.04]"
                  style={{
                    left: `${(todayAt * dayWidth).toString()}px`,
                    width: `${dayWidth.toString()}px`,
                  }}
                />
                <span
                  className="absolute bottom-0 z-10 w-0.5 -translate-x-1/2 bg-primary"
                  style={{
                    top: `${ruler.toString()}px`,
                    left: `${((todayAt + 0.5) * dayWidth).toString()}px`,
                  }}
                />
              </>
            )}
          </div>

          <div
            aria-hidden="true"
            data-side=""
            className="sticky start-0 z-[15] col-start-1 row-start-1 border-e border-border bg-(--timeline-bg)"
            style={{ width: `${TIMELINE_SIZES.side.toString()}px` }}
          />

          <div
            className="sticky top-0 z-30 col-start-1 row-start-1 flex self-start border-b border-border bg-(--timeline-bg)"
            style={{ height: `${ruler.toString()}px` }}
          >
            <div
              className="sticky start-0 z-20 flex shrink-0 items-end justify-between gap-1 border-e border-border bg-(--timeline-bg) py-2 pe-3 text-xs font-medium text-muted"
              style={{
                width: `${TIMELINE_SIZES.side.toString()}px`,
                paddingInlineStart: `${(TIMELINE_SIZES.inset + 6).toString()}px`,
              }}
            >
              <div
                aria-hidden="true"
                data-months-corner=""
                className="pointer-events-none absolute inset-x-0 top-0 border-b border-border bg-wash"
                style={{ height: `${TIMELINE_SIZES.months.toString()}px` }}
              />
              {scaleBar}
              <div className="flex items-center gap-1">
                {picker}
                {corner}
              </div>
            </div>
            <div
              className="relative h-full shrink-0"
              style={{ width: `${(days.length * dayWidth).toString()}px` }}
            >
              <div
                aria-hidden="true"
                data-months=""
                className="absolute inset-x-0 top-0 border-b border-border bg-wash"
                style={{ height: `${TIMELINE_SIZES.months.toString()}px` }}
              />
              {monthStarts.map((start, at) => {
                const end = monthStarts[at + 1] ?? days.length;

                return (
                  <div
                    key={days[start]}
                    className="absolute top-0 flex items-center border-s border-border text-xs font-medium text-text first:border-s-0"
                    style={{
                      left: `${(start * dayWidth).toString()}px`,
                      width: `${((end - start) * dayWidth).toString()}px`,
                      height: `${TIMELINE_SIZES.months.toString()}px`,
                    }}
                  >
                    <span
                      className="sticky truncate px-2"
                      style={{ left: `${TIMELINE_SIZES.side.toString()}px` }}
                    >
                      {parts[start]?.month}
                    </span>
                  </div>
                );
              })}
              {parts.map((day, index) => {
                const isToday = index === todayAt;
                const isNearToday = todayAt !== undefined && Math.abs(index - todayAt) < 3;
                const isShown = scale === "weeks" || isToday || (day.isMonday && !isNearToday);

                return isShown ? (
                  <span
                    key={days[index]}
                    title={day.whole}
                    data-today={isToday ? "" : undefined}
                    className="group/day absolute flex flex-col items-center justify-center gap-0.5 leading-none tabular-nums"
                    style={{
                      top: `${TIMELINE_SIZES.months.toString()}px`,
                      left: `${(index * dayWidth).toString()}px`,
                      width: `${dayWidth.toString()}px`,
                      height: `${TIMELINE_SIZES.days.toString()}px`,
                    }}
                  >
                    {scale === "weeks" ? (
                      <span className="text-[10px] font-medium text-muted uppercase">
                        {day.weekday}
                      </span>
                    ) : null}
                    <span
                      className={cn(
                        "rounded-[calc(20px*var(--round))] px-1.5 py-0.5 text-xs font-medium whitespace-nowrap",
                        isToday
                          ? "bg-primary font-semibold text-on-primary"
                          : day.isWeekend
                            ? "text-muted"
                            : "text-text",
                      )}
                    >
                      {day.number}
                    </span>
                  </span>
                ) : null;
              })}
            </div>
          </div>

          {runs.slice(first, last).map(({ row, shown, start, end, isOver, label }, offset) => {
            const index = first + offset;
            const left = start * dayWidth + 3;
            const open = () => {
              onOpen(row.id);
            };

            return (
              <div
                key={row.id}
                role="group"
                aria-label={row.title}
                className="group/row absolute inset-x-0 flex border-b border-border/60"
                style={{
                  top: `${(ruler + index * TIMELINE_SIZES.row).toString()}px`,
                  height: `${TIMELINE_SIZES.row.toString()}px`,
                }}
              >
                <div
                  className="sticky start-0 z-20 shrink-0 border-e border-border bg-(--timeline-bg) py-1"
                  style={{
                    width: `${TIMELINE_SIZES.side.toString()}px`,
                    paddingInlineStart: `${TIMELINE_SIZES.inset.toString()}px`,
                    paddingInlineEnd: `${TIMELINE_SIZES.inset.toString()}px`,
                  }}
                >
                  <TimelineShowCell row={row} onPress={open} />
                </div>
                <div
                  className="relative z-10 h-full shrink-0"
                  style={{ width: `${(days.length * dayWidth).toString()}px` }}
                >
                  <div
                    aria-hidden="true"
                    data-row-wash=""
                    className="pointer-events-none absolute inset-0 bg-wash-hover opacity-0 [transition:opacity_0.2s_ease] group-hover/row:opacity-100 motion-reduce:transition-none"
                  />
                  {shown.length === 0 ? null : (
                    <TimelineBar
                      tone={row.state?.tone ?? "quiet"}
                      left={left}
                      width={(end - start + 1) * dayWidth - 6}
                      dots={shown.map((release) => ({
                        id: release.id,
                        left: (release.at + 0.5) * dayWidth - left,
                        isOut: release.isOut,
                      }))}
                      isOver={isOver}
                      label={label}
                      onPress={open}
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
ReleaseTimeline.displayName = "ReleaseTimeline";

export { ReleaseTimeline };
