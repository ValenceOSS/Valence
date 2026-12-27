import {
  Copy as CopyFilledIcon,
  Download as DownloadFilledIcon,
  Radio as RadioIcon,
  RefreshCw as RefreshCwIcon,
  Search as SearchIcon,
  Terminal as TerminalIcon,
  X as XIcon,
} from '@keyline-icons/react/fill';
import { Spinner } from '@ValenceLabs/core/components/Spinner/Spinner';
import { sayAgain } from '@ValenceI18n/sayAgain';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  keepPreviousData,
  useInfiniteQuery,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { FormattedNumber } from '@ValenceLabs/core/components/FormattedNumber/FormattedNumber';
import { AppliedFilters } from '@ValenceLabs/core/components/AppliedFilters/AppliedFilters';
import { BarList } from '@ValenceScreens/components/BarList/BarList';
import { Toggle } from '@ValenceLabs/core/components/Toggle/Toggle';
import { ToggleGroup } from '@ValenceLabs/core/components/ToggleGroup/ToggleGroup';
import { LogConsole } from '@ValenceScreens/components/ObservabilityPage/components/LogExplorer/components/LogConsole/LogConsole';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Section } from '@ValenceLabs/core/components/Section/Section';
import { Card } from '@ValenceLabs/core/components/Card/Card';
import { FilterSplit } from '@ValenceLabs/core/components/FilterSplit/FilterSplit';
import { Icon } from '@ValenceLabs/core/components/Icon/Icon';
import { EmptyState } from '@ValenceLabs/core/components/EmptyState/EmptyState';
import { Select } from '@ValenceLabs/core/components/Select/Select';
import { SelectItem } from '@ValenceLabs/core/components/SelectItem/SelectItem';
import { Input } from '@ValenceLabs/core/components/Input/Input';
import { ButtonGroup } from '@ValenceLabs/core/components/ButtonGroup/ButtonGroup';
import { TimeBars } from '@ValenceLabs/graphs/components/TimeBars/TimeBars';
import { worked } from '@ValenceLabs/core/components/Toast/worked';
import { LOG_LEVELS, LOG_SOURCES } from '@ValenceContracts/schemas/Log';
import { adminQueries } from '@ValenceClient/query/adminQueries';
import { describeJobKind } from '@ValenceClient/admin/describeJobKind';
import { describeLogDay, describeLogTime } from '@ValenceClient/admin/describeLogTime';
import { describeLogSpan, describeLogTick } from '@ValenceClient/admin/describeLogTick';
import { logLineAsText } from '@ValenceClient/admin/logLineAsText';
import {
  logFacetsQueryFor,
  logHistogramQueryFor,
  logQueryFor,
} from '@ValenceClient/admin/logQueryFor';
import { logsAsText } from '@ValenceClient/admin/logsAsText';
import { logSearchFromView } from '@ValenceClient/admin/logSearchFromView';
import { logViewFromSearch } from '@ValenceClient/admin/logViewFromSearch';
import { logViewFromSelection } from '@ValenceClient/admin/logViewFromSelection';
import { logFilterId, logViewSelection } from '@ValenceClient/admin/logViewSelection';
import { useAnchoredNow } from '@ValenceScreens/admin/useAnchoredNow';
import { downloadText } from '@ValenceScreens/admin/downloadText';
import { applyTypedSearch } from '@ValenceScreens/admin/applyTypedSearch';
import { describeLogLevel } from '@ValenceScreens/admin/describeLogLevel';
import { LogDetailDialog } from '@ValenceScreens/components/ObservabilityPage/components/LogDetailDialog/LogDetailDialog';
import { LogLine } from './components/LogLine/LogLine';
import { timeRangeChoice } from '@ValenceScreens/components/ObservabilityPage/components/TimeRangeMenu/timeRangeChoice';
import { LevelToggles } from '@ValenceScreens/components/ObservabilityPage/components/LevelToggles/LevelToggles';
import type { FilterGroup } from '@ValenceLabs/core/components/FilterMenu/FilterMenu.types';
import type { LogView } from '@ValenceClient/admin/logView.types';
import type { LogLevel, LogRecord, LogSort } from '@ValenceContracts/schemas/Log';
import type { LogExplorerProps } from './LogExplorer.types';
import { PanelCardMenu } from '@ValenceScreens/components/PanelCardMenu/PanelCardMenu';
import { say } from '@ValenceI18n/say';
import { Sentence } from '@ValenceScreens/components/Sentence/Sentence';

const LIVE_EVERY_MS = 3000;

const TYPING_MS = 350;

const SORTS: readonly { id: LogSort; label: string; detail: string }[] = [
  {
    id: 'newest',
    label: say('common.newestFirst'),
    detail: say('common.newestFirst'),
  },
  {
    id: 'oldest',
    label: say('common.oldestFirst'),
    detail: say('common.oldestFirst'),
  },
  {
    id: 'severest',
    label: say('screens.observabilityPage.logExplorer.mostSeriousFirst'),
    detail: say('screens.observabilityPage.logExplorer.errorsThenWarnings'),
  },
  {
    id: 'busiest',
    label: say('screens.observabilityPage.logExplorer.mostRepeatedFirst'),
    detail: say('screens.observabilityPage.logExplorer.whatKeepsHappening'),
  },
];

const writeToClipboard = async (text: string): Promise<void> => {
  await navigator.clipboard.writeText(text);
};

const LOCAL_ZONE =
  new Intl.DateTimeFormat(undefined, { timeZoneName: 'short' })
    .formatToParts(new Date())
    .find((part) => part.type === 'timeZoneName')?.value ?? '';

/**
 * Reads the server's log the way an operator investigates with it: a graph of what happened when,
 * the sources and jobs that said the most, and the lines themselves beneath — every one of them
 * narrowing the rest when pressed.
 *
 * Filters are the same few words wherever they come from. Choosing from the menu, pressing a bar in
 * the top lists, pressing an identifier in an open line and typing `job:abc123` followed by a space
 * all arrive at the same chip, and the chips are the whole of what the log is narrowed to. Dragging
 * across the graph zooms into a stretch of time, and the graph, the figures and the lines all follow.
 *
 * The figures, the graph and the lines are asked of the server together and describe the same
 * records, so they cannot disagree. Turning live on asks again every few seconds; the graph and the
 * lines are kept on screen while the answer is fetched rather than blinking away. The lines go back
 * to their first page as it is turned on, since every page read is read again each time, and more
 * are read only when asked for while it is on.
 *
 * @param definitions - The jobs the server offers, for offering their kinds as filters.
 * @param search - What the address says the log is narrowed to, ordered by and zoomed to.
 * @param onSearchChange - Told each change, to write into the address.
 * @param onTraceJob - Told a job's id, to follow everything that job did.
 * @param copy - How text reaches the clipboard.
 * @param download - How a file is handed over.
 */
const LogExplorer = ({
  definitions,
  search,
  onSearchChange,
  onTraceJob,
  copy = writeToClipboard,
  download = downloadText,
}: LogExplorerProps) => {
  const { q, range, from, until, sort } = search;
  const parsed = useMemo(
    () =>
      logViewFromSearch({
        ...(q === undefined ? {} : { q }),
        ...(range === undefined ? {} : { range }),
        ...(from === undefined ? {} : { from }),
        ...(until === undefined ? {} : { until }),
        ...(sort === undefined ? {} : { sort }),
      }),
    [q, range, from, until, sort],
  );
  const view = parsed.view;
  const [typed, setTyped] = useState(parsed.text);
  const said = useRef(parsed.text);
  const [anchor, setAnchor] = useAnchoredNow(range);
  const [isLive, setIsLive] = useState(false);
  const [isWrapped, setIsWrapped] = useState(false);
  const [isConsole, setIsConsole] = useState(false);
  const [hasTime, setHasTime] = useState(true);
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const [reading, setReading] = useState<LogRecord | null>(null);

  useEffect(() => {
    if (parsed.text !== said.current) {
      said.current = parsed.text;
      setTyped(parsed.text);
    }
  }, [parsed.text]);

  useEffect(() => {
    const words = typed.trim();

    if (words === said.current) {
      return;
    }

    const timer = setTimeout(() => {
      said.current = words;
      onSearchChange(logSearchFromView(view, words));
      setAnchor();
    }, TYPING_MS);

    return () => {
      clearTimeout(timer);
    };
  }, [typed, view, onSearchChange, setAnchor]);

  const shown = useMemo<LogView>(() => ({ ...view, search: parsed.text }), [view, parsed.text]);
  const asked = useMemo(
    () => ({
      records: logQueryFor(shown, anchor),
      histogram: logHistogramQueryFor({ ...shown, levels: [...LOG_LEVELS] }, anchor),
      facets: logFacetsQueryFor(shown, anchor),
    }),
    [shown, anchor],
  );

  const cache = useQueryClient();
  const watching = isLive ? LIVE_EVERY_MS : false;
  const logPages = adminQueries.logPages(asked.records);
  const askedLogs = useInfiniteQuery({
    ...logPages,
    placeholderData: keepPreviousData,
    refetchInterval: watching,
  });
  const askedHistogram = useQuery({
    ...adminQueries.logHistogram(asked.histogram),
    placeholderData: keepPreviousData,
    refetchInterval: watching,
  });
  const askedFacets = useQuery({
    ...adminQueries.logFacets(asked.facets),
    placeholderData: keepPreviousData,
    refetchInterval: watching,
  });

  const pages = askedLogs.data?.pages;
  const records = useMemo(() => {
    const seen = new Set<string>();
    const found: LogRecord[] = [];

    for (const record of (pages ?? []).flatMap((page) => page.records)) {
      if (!seen.has(record.id)) {
        seen.add(record.id);
        found.push(record);
      }
    }

    return found;
  }, [pages]);
  const total = pages?.at(-1)?.total ?? 0;
  const histogram = askedHistogram.data;
  const spanMs = histogram === undefined ? 0 : histogram.untilMs - histogram.fromMs;
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = askedLogs;
  const scroller = useRef<HTMLDivElement>(null);
  const sentinel = useRef<HTMLLIElement>(null);
  const canWatchTheEnd = typeof IntersectionObserver !== 'undefined';

  useEffect(() => {
    const end = sentinel.current;

    if (!canWatchTheEnd || isLive || end === null || !hasNextPage || isFetchingNextPage) {
      return;
    }

    const watcher = new IntersectionObserver(
      (seen) => {
        if (seen.some((one) => one.isIntersecting)) {
          void fetchNextPage();
        }
      },
      { root: scroller.current, rootMargin: '0px 0px 240px 0px' },
    );

    watcher.observe(end);

    return () => {
      watcher.disconnect();
    };
  }, [canWatchTheEnd, isLive, hasNextPage, isFetchingNextPage, fetchNextPage, records.length]);

  const change = (next: LogView) => {
    said.current = typed.trim();
    onSearchChange(logSearchFromView(next, typed.trim()));
    setAnchor();
  };

  const narrowTo = (filterId: string) => {
    change(applyTypedSearch(`${filterId} `, view).view);
  };

  const withLevels = (filters: ReadonlySet<string>): LogView =>
    logViewFromSelection(
      view,
      new Set([...filters, ...view.levels.map((level) => logFilterId('level', level))]),
    );

  const toggleLevel = (level: LogLevel) => {
    const isOn = view.levels.includes(level);

    if (isOn && view.levels.length === 1) {
      return;
    }

    change({
      ...view,
      levels: LOG_LEVELS.filter((one) => (one === level ? !isOn : view.levels.includes(one))),
    });
  };

  const kindOptions = useMemo(
    () => [...new Set([...definitions.map((definition) => definition.kind), ...view.jobKinds])],
    [definitions, view.jobKinds],
  );
  const labels = useMemo(
    () => new Map(definitions.map((definition) => [definition.kind, sayAgain(definition.label)])),
    [definitions],
  );
  const selection = useMemo(
    () => new Set([...logViewSelection(view)].filter((id) => !id.startsWith('level:'))),
    [view],
  );
  const groups = useMemo<FilterGroup[]>(() => {
    const identifiers = [
      ['job', view.ids.jobId, say('common.job')],
      ['library', view.ids.libraryId, say('common.library')],
      ['media', view.ids.mediaId, say('common.media')],
      ['session', view.ids.sessionId, say('common.session')],
      ['request', view.ids.requestId, say('common.request')],
    ].flatMap(([key, value, name]) =>
      key === undefined || value === undefined || name === undefined
        ? []
        : [{ id: logFilterId(key, value), label: `${name} ${value}` }],
    );

    return [
      {
        name: say('common.source'),
        options: LOG_SOURCES.map((source) => ({
          id: logFilterId('source', source),
          label: source,
        })),
      },
      {
        name: say('common.job'),
        options: kindOptions.map((kind) => ({
          id: logFilterId('kind', kind),
          label: describeJobKind(kind, labels),
        })),
      },
      ...(identifiers.length === 0
        ? []
        : [
            { name: say('screens.observabilityPage.logExplorer.identifier'), options: identifiers },
          ]),
    ];
  }, [kindOptions, labels, view.ids]);

  const applied = selection;

  const copyVisible = () => {
    void copy(logsAsText(records)).then(() => {
      worked(say('common.copiedToTheClipboard'));
    });
  };

  const lines = records.flatMap((record, at) => {
    const previous = records[at - 1];
    const isNewDay =
      previous === undefined || describeLogDay(previous.atMs) !== describeLogDay(record.atMs);

    return [
      ...(isNewDay
        ? [
            <li
              key={`day-${record.id}`}
              role="separator"
              className="bg-wash px-3 py-1 text-[0.6875rem] font-medium text-muted"
            >
              {describeLogDay(record.atMs)}
            </li>,
          ]
        : []),
      <LogLine
        key={record.id}
        record={record}
        isExpanded={open.has(record.id)}
        isWrapped={isWrapped}
        hasTime={hasTime}
        onToggle={() => {
          setOpen((was) => {
            const next = new Set(was);

            if (!next.delete(record.id)) {
              next.add(record.id);
            }

            return next;
          });
        }}
        onFilter={narrowTo}
        onOpen={() => {
          setReading(record);
        }}
        onCopy={() => {
          void copy(logLineAsText(record)).then(() => {
            worked(say('screens.observabilityPage.logExplorer.copiedTheLine'));
          });
        }}
        onTrace={onTraceJob}
        describeKind={(kind) => describeJobKind(kind, labels)}
      />,
    ];
  });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="min-w-56 flex-1">
          <Input
            size="sm"
            icon={SearchIcon}
            type="search"
            aria-label={say('screens.observabilityPage.logExplorer.searchTheLog')}
            placeholder={say('screens.observabilityPage.logExplorer.searchOrFilterWithLevelError')}
            value={typed}
            onValueChange={(next) => {
              const applied = applyTypedSearch(next, view);

              setTyped(applied.typed);

              if (applied.view !== view) {
                said.current = applied.typed.trim();
                onSearchChange(logSearchFromView(applied.view, applied.typed.trim()));
                setAnchor();
              }
            }}
          />
        </div>

        <FilterSplit
          size="sm"
          scope={timeRangeChoice(search, onSearchChange)}
          label={say('screens.observabilityPage.logExplorer.filterTheLog')}
          groups={groups}
          selected={selection}
          onChange={(next) => {
            change(withLevels(next));
          }}
        />

        <div className="w-40 shrink-0">
          <Select
            size="sm"
            aria-label={say('common.order')}
            value={view.sort}
            onValueChange={(id) => {
              const sort = SORTS.find((one) => one.id === id);

              if (sort !== undefined) {
                change({ ...view, sort: sort.id });
              }
            }}
          >
            {SORTS.map((one) => (
              <SelectItem key={one.id} value={one.id} detail={one.detail}>
                {one.label}
              </SelectItem>
            ))}
          </Select>
        </div>

        <ButtonGroup
          label={say('screens.observabilityPage.logExplorer.filterTheLog')}
          variant="secondary"
        >
          <Button
            variant="secondary"
            size="sm"
            pressed={isLive}
            onClick={() => {
              if (!isLive) {
                void cache.cancelQueries({ queryKey: logPages.queryKey }).then(() => {
                  cache.setQueryData(logPages.queryKey, (read) =>
                    read === undefined
                      ? read
                      : { pages: read.pages.slice(0, 1), pageParams: read.pageParams.slice(0, 1) },
                  );
                });
              }

              setIsLive(!isLive);
            }}
            icon={RadioIcon}
          >
            {say('common.live')}
          </Button>

          <Button
            variant="secondary"
            size="sm"
            label={say('screens.observabilityPage.logExplorer.readTheLogAgain')}
            onClick={() => {
              setAnchor();
            }}
            icon={RefreshCwIcon}
          />

          <PanelCardMenu
            size="sm"
            label={say('screens.mediaDetailDialog.moreToDoWithThis')}
            groups={[
              {
                items: [
                  {
                    id: 'copy',
                    label: say('screens.observabilityPage.logExplorer.copyTheseLines'),
                    icon: CopyFilledIcon,
                    isDisabled: records.length === 0,
                    onChoose: copyVisible,
                  },
                  {
                    id: 'download',
                    label: say('screens.observabilityPage.logExplorer.downloadTheseLines'),
                    icon: DownloadFilledIcon,
                    isDisabled: records.length === 0,
                    onChoose: () => {
                      download(
                        `valence-log-${new Date().toISOString().slice(0, 10)}.txt`,
                        logsAsText(records),
                      );
                    },
                  },
                ],
              },
              {
                name: say('common.view'),
                items: [
                  {
                    id: 'wrap',
                    label: isWrapped
                      ? say('screens.observabilityPage.logExplorer.cutLongLinesShort')
                      : say('screens.observabilityPage.logExplorer.wrapLongLines'),
                    onChoose: () => {
                      setIsWrapped((was) => !was);
                    },
                  },
                  {
                    id: 'time',
                    label: hasTime
                      ? say('screens.observabilityPage.logExplorer.hideTheTime')
                      : say('screens.observabilityPage.logExplorer.showTheTime'),
                    onChoose: () => {
                      setHasTime((was) => !was);
                    },
                  },
                ],
              },
            ]}
          />
        </ButtonGroup>
      </div>

      {applied.size === 0 && view.zoom === null ? null : (
        <div className="flex flex-wrap items-center gap-2">
          <AppliedFilters
            groups={groups}
            selected={applied}
            onRemove={(id) => {
              const next = new Set(selection);

              next.delete(id);
              change(withLevels(next));
            }}
            onClear={() => {
              change({
                ...view,
                sources: [],
                jobKinds: [],
                ids: {},
              });
            }}
          />

          {view.zoom === null ? null : (
            <Button
              variant="secondary"
              size="xs"
              onClick={() => {
                change({ ...view, zoom: null });
              }}
            >
              {say('screens.observabilityPage.logExplorer.zoomedToFromMsUntilMs', {
                fromMs: describeLogTime(view.zoom.fromMs),
                untilMs: describeLogTime(view.zoom.untilMs),
              })}
              <Icon of={XIcon} size={13} />
            </Button>
          )}
        </div>
      )}

      <Card look="well" className="flex flex-col gap-3">
        <LevelToggles
          histogram={histogram}
          levels={view.levels}
          isReading={askedHistogram.isFetching}
          onToggle={toggleLevel}
        />

        {histogram === undefined ? null : (
          <TimeBars
            empty={say('ui.timeBars.nothingInThisTime')}
            pickHint={say('ui.timeBars.dragAcrossTheBarsToZoom')}
            legend={false}
            bars={histogram.buckets.map((bucket) => ({
              atMs: bucket.atMs,
              values: {
                debug: bucket.debug,
                info: bucket.info,
                warn: bucket.warn,
                error: bucket.error,
              },
            }))}
            series={LOG_LEVELS.filter((level) => view.levels.includes(level)).map((level) => ({
              key: level,
              label: describeLogLevel(level).label,
              colour: describeLogLevel(level).colour,
            }))}
            bucketMs={histogram.bucketMs}
            label={say('screens.observabilityPage.logExplorer.howManyEventsTheLogHolds')}
            formatTick={(atMs) => describeLogTick(atMs, spanMs)}
            formatSpan={describeLogSpan}
            onPickRange={(fromMs, untilMs) => {
              change({ ...view, zoom: { fromMs, untilMs } });
            }}
          />
        )}
      </Card>

      <div className="grid gap-x-8 gap-y-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Section
          inset
          title={say('screens.observabilityPage.logExplorer.logLines')}
          actions={
            <div className="flex items-center gap-3">
              <span aria-live="polite" className="text-xs tabular-nums text-muted max-sm:hidden">
                <Sentence
                  words="screens.observabilityPage.logExplorer.showingShownOfTotal"
                  fillings={{
                    shown: <FormattedNumber value={records.length} />,
                    total: <FormattedNumber value={total} />,
                  }}
                />
              </span>

              <ToggleGroup
                label={say('common.view')}
                size="xs"
                value={isConsole ? 'console' : 'table'}
                onValueChange={(id) => {
                  setIsConsole(id === 'console');
                }}
              >
                <Toggle value="table">{say('screens.logExplorer.asATable')}</Toggle>
                <Toggle value="console">{say('screens.logExplorer.asTheConsole')}</Toggle>
              </ToggleGroup>
            </div>
          }
        >
          <div className="relative min-h-[26rem] flex-1">
            <div
              ref={scroller}
              className="max-h-[70svh] overflow-y-auto overscroll-contain lg:absolute lg:inset-0 lg:max-h-none"
            >
              {askedLogs.isPending ? (
                <p className="py-6 text-sm text-muted">
                  {say('screens.observabilityPage.logExplorer.readingTheLog')}
                </p>
              ) : records.length === 0 ? (
                <EmptyState
                  size="compact"
                  icon={TerminalIcon}
                  title={say('screens.observabilityPage.logExplorer.noLogLinesMatchThis')}
                  detail={say('screens.observabilityPage.logExplorer.tryALongerTimeRangeOr')}
                />
              ) : (
                <>
                  {isConsole ? <LogConsole records={records} isWrapped={isWrapped} /> : null}
                  <ul
                    aria-label={say('screens.observabilityPage.logExplorer.logLines')}
                    className="flex flex-col gap-0.5 [&>li:nth-child(even):not([class*='bg-'])]:bg-wash/50"
                  >
                    {isConsole ? null : (
                      <li
                        aria-hidden
                        className="sticky top-0 z-10 flex gap-4 border-b border-line bg-raised px-3 py-2.5 text-[0.8125rem] text-muted"
                      >
                        <span className="w-28 shrink-0">
                          {say('screens.logExplorer.timeInZone', { zone: LOCAL_ZONE })}
                        </span>
                        <span className="w-24 shrink-0">
                          {say('screens.logDetailDialog.level')}
                        </span>
                        <span className="hidden w-24 shrink-0 sm:block">
                          {say('common.source')}
                        </span>
                        <span>{say('screens.adminArea.sessionCard.message')}</span>
                      </li>
                    )}

                    {isConsole ? null : lines}

                    <li ref={sentinel} className="flex justify-center py-3 text-xs text-muted">
                      {isFetchingNextPage ? (
                        say('screens.observabilityPage.logExplorer.loadingMore')
                      ) : hasNextPage ? (
                        canWatchTheEnd && !isLive ? null : (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              void fetchNextPage();
                            }}
                          >
                            {say('common.showMore')}
                          </Button>
                        )
                      ) : records.length < total ? (
                        say('screens.observabilityPage.logExplorer.thatIsAsFarBackAs')
                      ) : (
                        say('screens.observabilityPage.logExplorer.thatIsEverything')
                      )}
                    </li>
                  </ul>
                </>
              )}
            </div>
          </div>
        </Section>

        <div className="flex flex-col gap-6">
          <Section inset title={say('screens.observabilityPage.logExplorer.topSources')}>
            {askedFacets.isPending ? (
              <Spinner center="area" size="sm" label={say('common.loading')} />
            ) : (
              <BarList
                label={say('screens.observabilityPage.logExplorer.sourcesThatLoggedTheMost')}
                heading={say('common.source')}
                valueHeading={say('common.events')}
                emptyMessage={say('screens.observabilityPage.logExplorer.nothingLoggedInThisTime')}
                items={(askedFacets.data?.sources ?? []).map((facet) => ({
                  id: logFilterId('source', facet.value),
                  label: facet.value,
                  value: facet.events,
                }))}
                chosen={selection}
                onChoose={narrowTo}
              />
            )}
          </Section>

          <Section inset title={say('screens.observabilityPage.logExplorer.topJobs')}>
            {askedFacets.isPending ? (
              <Spinner center="area" size="sm" label={say('common.loading')} />
            ) : (
              <BarList
                label={say('screens.observabilityPage.logExplorer.kindsOfJobThatLoggedThe')}
                heading={say('common.job')}
                valueHeading={say('common.events')}
                emptyMessage={say('screens.observabilityPage.logExplorer.noJobLoggedInThisTime')}
                items={(askedFacets.data?.jobKinds ?? []).map((facet) => ({
                  id: logFilterId('kind', facet.value),
                  label: describeJobKind(facet.value, labels),
                  value: facet.events,
                }))}
                chosen={selection}
                onChoose={narrowTo}
              />
            )}
          </Section>
        </div>
      </div>

      <LogDetailDialog
        record={reading}
        isOpen={reading !== null}
        onClose={() => {
          setReading(null);
        }}
        onOpenJob={(jobId) => {
          setReading(null);
          onTraceJob(jobId);
        }}
      />
    </div>
  );
};

LogExplorer.displayName = 'LogExplorer';

export { LogExplorer };
