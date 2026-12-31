import { MoreVertical as MoreVerticalIcon } from "@keyline-icons/react/fill";
import { GroupedMenu } from "@ValenceScreens/components/GroupedMenu/GroupedMenu";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { LogLevelBadge } from "@ValenceScreens/components/LogLevelBadge/LogLevelBadge";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { cn } from "@ValenceLabs/core/functions/cn";
import { describeLogTime } from "@ValenceClient/admin/describeLogTime";
import { logFilterId } from "@ValenceClient/admin/logViewSelection";
import { describeLogLevel } from "@ValenceScreens/admin/describeLogLevel";
import type { LogLineProps } from "@ValenceScreens/components/ObservabilityPage/components/LogExplorer/components/LogLine/LogLine.types";
import { t } from "@ValenceI18n/t";

const CONTEXT_FIELDS = [
  ["jobId", "job", t("common.job")],
  ["jobKind", "kind", t("screens.logExplorer.logLine.kindOfJob")],
  ["libraryId", "library", t("common.library")],
  ["mediaId", "media", t("common.media")],
  ["sessionId", "session", t("common.session")],
  ["requestId", "request", t("common.request")],
] as const;

const SHORT = 8;

/**
 * One record of the log as a dense line — when, how serious, where from, what it said and how often —
 * that opens in place to show its detail and every identifier it carries, each of which narrows the
 * whole log to that one thing when pressed. The menu beside it does the same without opening it.
 *
 * The level is said in words and in colour along the edge, so neither is the only way to tell an error
 * from chatter. A long message is cut to one line until the line is opened, or wrapped throughout
 * where the explorer has been told to wrap.
 *
 * @param record - The record.
 * @param isExpanded - Whether the line is open.
 * @param isWrapped - Whether a long message wraps rather than being cut.
 * @param hasTime - Whether to show when it was written.
 * @param onToggle - Told to open or close the line.
 * @param onFilter - Told the name of a filter to narrow the log to, such as `job:abc`.
 * @param onOpen - Told to open the record in full.
 * @param onCopy - Told to copy the line as text.
 * @param onTrace - Told a job's id, to follow everything that job did.
 * @param describeKind - Says a kind of job in words, so it is not shown as the code it is.
 */
const LogLine = ({
  record,
  isExpanded,
  isWrapped,
  hasTime,
  onToggle,
  onFilter,
  onOpen,
  onCopy,
  onTrace,
  describeKind,
}: LogLineProps) => {
  const look = describeLogLevel(record.level);
  const context = CONTEXT_FIELDS.flatMap(([field, key, name]) => {
    const value = record.context[field];

    return value === null ? [] : [{ key, name, value }];
  });
  const jobId = record.context.jobId;

  return (
    <li
      className={cn(
        "rounded-lg transition-colors duration-150 hover:bg-wash",
        isExpanded
          ? "bg-wash"
          : record.level === "error"
            ? "bg-error/[0.06]"
            : record.level === "warn"
              ? "bg-warning/[0.06]"
              : "",
      )}
    >
      <div className="flex items-start">
        <Button
          variant="plain"
          size="sm"
          aria-expanded={isExpanded}
          aria-label={`${look.label} from ${record.source}: ${record.message}`}
          className="h-auto min-w-0 flex-1 items-start justify-start gap-4 px-3 py-2 text-start font-mono text-[0.8125rem]"
          onClick={onToggle}
        >
          {hasTime ? (
            <time className="w-28 shrink-0 tabular-nums text-text">
              {describeLogTime(record.atMs)}
              <span className="text-muted">
                .{(record.atMs % 1000).toString().padStart(3, "0")}
              </span>
            </time>
          ) : null}

          <span className="flex w-24 shrink-0">
            <LogLevelBadge level={record.level} />
          </span>

          <span className="hidden w-24 shrink-0 truncate text-text sm:block">{record.source}</span>

          <span
            className={cn(
              "min-w-0 flex-1 text-text",
              isWrapped || isExpanded ? "whitespace-pre-wrap break-words" : "truncate",
            )}
          >
            {record.message}
          </span>

          {record.count > 1 ? (
            <Badge size="sm" tone="quiet">
              {`×${record.count.toLocaleString()}`}
            </Badge>
          ) : null}
        </Button>

        <GroupedMenu
          label={t("screens.logExplorer.logLine.actionsForThisLine")}
          size="sm"
          align="end"
          icon={MoreVerticalIcon}
          groups={[
            {
              items: [
                {
                  id: "open",
                  label: t("screens.logExplorer.logLine.showLogDetails"),
                  onChoose: onOpen,
                },
                {
                  id: "copy",
                  label: t("screens.logExplorer.logLine.copyLogLine"),
                  onChoose: onCopy,
                },
              ],
            },
            {
              name: t("screens.logExplorer.logLine.narrowTheLogTo"),
              items: [
                {
                  id: "level",
                  label: t("screens.logExplorer.logLine.onlyLevelLines", { level: record.level }),
                  onChoose: () => {
                    onFilter(logFilterId("level", record.level));
                  },
                },
                {
                  id: "source",
                  label: t("screens.logExplorer.logLine.onlySource", { source: record.source }),
                  onChoose: () => {
                    onFilter(logFilterId("source", record.source));
                  },
                },
                ...context.map(({ key, name, value }) => ({
                  id: key,
                  label: `${name} ${key === "kind" ? describeKind(value) : value.length <= SHORT ? value : `${value.slice(0, SHORT)}…`}`,
                  onChoose: () => {
                    onFilter(logFilterId(key, value));
                  },
                })),
              ],
            },
            ...(jobId === null
              ? []
              : [
                  {
                    items: [
                      {
                        id: "trace",
                        label: t("screens.logExplorer.logLine.traceThisJob"),
                        onChoose: () => {
                          onTrace(jobId);
                        },
                      },
                    ],
                  },
                ]),
          ]}
        />
      </div>

      {isExpanded ? (
        <div className="flex flex-col gap-2 pb-2 ps-9 pe-3">
          {record.detail === null ? null : (
            <pre className="overflow-x-auto whitespace-pre-wrap break-words rounded-md bg-wash px-3 py-2 font-mono text-xs leading-relaxed text-muted">
              {record.detail}
            </pre>
          )}

          {context.length === 0 ? null : (
            <ul aria-label={t("common.source")} className="flex flex-wrap gap-1.5">
              {context.map(({ key, name, value }) => (
                <li key={key}>
                  <Button
                    variant="secondary"
                    size="xs"
                    aria-label={t("screens.logExplorer.logLine.narrowTheLogToNameValue", {
                      name,
                      value,
                    })}
                    onClick={() => {
                      onFilter(logFilterId(key, value));
                    }}
                  >
                    <span className="text-muted">{name}</span>{" "}
                    <span className={key === "kind" ? "" : "font-mono"}>
                      {key === "kind" ? describeKind(value) : value}
                    </span>
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </li>
  );
};

LogLine.displayName = "LogLine";

export { LogLine };
