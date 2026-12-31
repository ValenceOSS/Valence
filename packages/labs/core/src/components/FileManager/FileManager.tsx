import { useEffect, useMemo, useRef, useState, type DragEvent, type KeyboardEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  FileArrowUp,
  FolderOpen,
  LayoutColumns,
  GridSquares,
  List,
  PanelRight,
  Search,
  X,
} from "@keyline-icons/react";
import { Breadcrumbs } from "@ValenceLabs/core/components/Breadcrumbs/Breadcrumbs";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { EmptyState } from "@ValenceLabs/core/components/EmptyState/EmptyState";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { ContextMenuRoot } from "@ValenceLabs/core/components/ContextMenuRoot/ContextMenuRoot";
import { ContextMenuTrigger } from "@ValenceLabs/core/components/ContextMenuTrigger/ContextMenuTrigger";
import { DropdownPopup } from "@ValenceLabs/core/components/DropdownPopup/DropdownPopup";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { Toggle } from "@ValenceLabs/core/components/Toggle/Toggle";
import { ToggleGroup } from "@ValenceLabs/core/components/ToggleGroup/ToggleGroup";
import { FileColumns } from "@ValenceLabs/core/components/FileManager/components/FileColumns/FileColumns";
import { FileGrid } from "@ValenceLabs/core/components/FileManager/components/FileGrid/FileGrid";
import { FileInspector } from "@ValenceLabs/core/components/FileManager/components/FileInspector/FileInspector";
import { FileList } from "@ValenceLabs/core/components/FileManager/components/FileList/FileList";
import { FilePlaces } from "@ValenceLabs/core/components/FileManager/components/FilePlaces/FilePlaces";
import { hasFinePointer } from "@ValenceLabs/core/functions/hasFinePointer";
import { cn } from "@ValenceLabs/core/functions/cn";
import { FILE_MANAGER_LABELS } from "@ValenceLabs/core/components/FileManager/FILE_MANAGER_LABELS";
import { perRowOf } from "@ValenceLabs/core/components/FileManager/perRowOf";
import { rangeBetween } from "@ValenceLabs/core/components/FileManager/rangeBetween";
import { sortEntries } from "@ValenceLabs/core/components/FileManager/sortEntries";
import { stepIndex } from "@ValenceLabs/core/components/FileManager/stepIndex";
import { useMarquee } from "@ValenceLabs/core/components/FileManager/useMarquee";
import type {
  FileColumn,
  FileEntry,
  FileManagerProps,
  FileManagerView,
  FileSort,
} from "@ValenceLabs/core/components/FileManager/FileManager.types";
import type { FileEntryProps } from "@ValenceLabs/core/components/FileManager/FileView.types";

const NO_IDS: readonly string[] = [];
const NO_COLUMNS: readonly FileColumn[] = [];
const DRAGGED = "application/x-file-manager-entries";

/**
 * A file manager: a folder's contents as a list, a grid of tiles or columns walking down from the
 * top, with a trail to climb back up, back and forward through where it has been, a search box,
 * places down its side and a panel telling what is selected. Entries are picked as on a desktop —
 * a click picks one, a modified click adds or extends, arrows move — and opened with a double
 * click, Enter or, on a touch screen, a tap. It holds no files itself: what a folder holds, where
 * it is and what happens when something opens are the caller's, so it serves a file browser and a
 * folder picker alike.
 */
const FileManager = ({
  label,
  trail,
  onNavigate,
  entries,
  loading = false,
  error,
  empty,
  view: shownView,
  defaultView = "list",
  onViewChange,
  views,
  levels,
  columns = NO_COLUMNS,
  selected: shownSelected,
  onSelectedChange,
  multiple = true,
  onOpen,
  menuOf,
  inspect,
  here,
  onMove,
  onDropFiles,
  hasInspector = true,
  inspectorOpen: shownInspectorOpen,
  defaultInspectorOpen = true,
  onInspectorOpenChange,
  search,
  onSearchChange,
  places,
  actions,
  selectionActions,
  footer,
  labels: someLabels,
  height = "fill",
  className,
}: FileManagerProps) => {
  const labels = useMemo(() => ({ ...FILE_MANAGER_LABELS, ...someLabels }), [someLabels]);
  const [ownView, setOwnView] = useState(defaultView);
  const view = shownView ?? ownView;
  const [ownSelected, setOwnSelected] = useState<readonly string[]>(NO_IDS);
  const selected = shownSelected ?? ownSelected;
  const [ownInspectorOpen, setOwnInspectorOpen] = useState(defaultInspectorOpen);
  const inspectorOpen = shownInspectorOpen ?? ownInspectorOpen;
  const [sort, setSort] = useState<FileSort>({ by: "name", descending: false });
  const [anchor, setAnchor] = useState<string | null>(null);
  const [focused, setFocused] = useState<string | null>(null);
  const [pointed, setPointed] = useState<FileEntry | null>(null);
  const [past, setPast] = useState<readonly string[]>(NO_IDS);
  const [ahead, setAhead] = useState<readonly string[]>(NO_IDS);
  const body = useRef<HTMLDivElement>(null);
  const dragged = useRef<readonly string[]>(NO_IDS);
  const [dropOn, setDropOn] = useState<string | null>(null);
  const [isFileOver, setIsFileOver] = useState(false);
  const current = trail[trail.length - 1]?.value ?? "";
  const left = useRef(current);
  const offered = views ?? (levels === undefined ? ["list", "grid"] : ["list", "grid", "columns"]);
  const shown = useMemo(() => sortEntries(entries, sort, columns), [entries, sort, columns]);
  const chosen = useMemo(
    () => shown.filter((entry) => selected.includes(entry.id)),
    [shown, selected],
  );

  const select = (ids: string[]) => {
    setOwnSelected(ids);
    onSelectedChange?.(ids);
  };

  const marquee = useMarquee({ body, selected, onSelect: select, enabled: true });

  const canTake = (event: DragEvent, into: string) =>
    (onMove !== undefined &&
      event.dataTransfer.types.includes(DRAGGED) &&
      !dragged.current.includes(into)) ||
    (onDropFiles !== undefined && event.dataTransfer.types.includes("Files"));

  const take = (event: DragEvent, into: string) => {
    event.preventDefault();
    setDropOn(null);
    setIsFileOver(false);
    if (event.dataTransfer.types.includes(DRAGGED)) {
      if (!dragged.current.includes(into)) onMove?.([...dragged.current], into);
    } else if (event.dataTransfer.files.length > 0) {
      onDropFiles?.([...event.dataTransfer.files], into);
    }
    dragged.current = NO_IDS;
  };

  useEffect(() => {
    if (left.current === current) return;
    left.current = current;
    setOwnSelected(NO_IDS);
    setAnchor(null);
    setFocused(null);
    if (selected.length > 0) onSelectedChange?.([]);
  }, [current, selected.length, onSelectedChange]);

  const go = (id: string) => {
    if (id === current) return;
    setPast([...past, current]);
    setAhead(NO_IDS);
    onNavigate(id);
  };
  const back = () => {
    const to = past[past.length - 1];
    if (to === undefined) return;
    setPast(past.slice(0, -1));
    setAhead([current, ...ahead]);
    onNavigate(to);
  };
  const forward = () => {
    const to = ahead[0];
    if (to === undefined) return;
    setAhead(ahead.slice(1));
    setPast([...past, current]);
    onNavigate(to);
  };
  const open = (entry: FileEntry) => {
    if (entry.disabled === true) return;
    if (entry.kind === "folder") go(entry.id);
    else onOpen?.(entry);
  };
  const chooseView = (next: FileManagerView) => {
    setOwnView(next);
    onViewChange?.(next);
  };
  const toggleInspector = () => {
    setOwnInspectorOpen(!inspectorOpen);
    onInspectorOpenChange?.(!inspectorOpen);
  };

  const focusEntry = (id: string) => {
    setFocused(id);
    const entry = body.current?.querySelector<HTMLElement>(`[data-entry="${CSS.escape(id)}"]`);
    entry?.focus({ preventScroll: true });
    entry?.scrollIntoView({ block: "nearest", inline: "nearest" });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.target instanceof HTMLInputElement) return;
    const ids = shown.map((entry) => entry.id);
    const at = focused === null ? -1 : ids.indexOf(focused);
    const here = shown[at];

    if (event.key === "Enter" && here !== undefined) {
      event.preventDefault();
      open(here);
      return;
    }
    if (event.key === "Escape" && selected.length > 0) {
      event.preventDefault();
      select([]);
      return;
    }
    if (view === "columns" && event.key === "ArrowLeft") {
      const up = trail[trail.length - 2];
      if (up !== undefined) {
        event.preventDefault();
        go(up.value);
      }
      return;
    }
    if (view === "columns" && event.key === "ArrowRight") {
      if (here?.kind === "folder") {
        event.preventDefault();
        open(here);
      }
      return;
    }

    const to = stepIndex(event.key, at, ids.length, view === "grid" ? perRowOf(body.current) : 1);
    const id = to === null ? undefined : ids[to];
    if (id === undefined) return;

    event.preventDefault();
    focusEntry(id);
    if (event.shiftKey && multiple && anchor !== null) select(rangeBetween(ids, anchor, id));
    else {
      setAnchor(id);
      select([id]);
    }
  };

  const entryProps = (entry: FileEntry): FileEntryProps => {
    const isFocusable = focused === null ? entry.id === shown[0]?.id : entry.id === focused;

    return {
      "data-entry": entry.id,
      tabIndex: isFocusable ? 0 : -1,
      pressed: selected.includes(entry.id),
      disabled: entry.disabled,
      onFocus: () => {
        setFocused(entry.id);
      },
      "data-drop": dropOn === entry.id ? "" : undefined,
      draggable: onMove !== undefined && entry.disabled !== true,
      onDragStart: (event) => {
        const ids = selected.includes(entry.id) ? selected : [entry.id];
        if (!selected.includes(entry.id)) {
          setAnchor(entry.id);
          select([entry.id]);
        }
        dragged.current = ids;
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData(DRAGGED, ids.join("\n"));
      },
      onDragEnd: () => {
        dragged.current = NO_IDS;
        setDropOn(null);
      },
      ...(entry.kind === "folder"
        ? {
            onDragOver: (event: DragEvent<HTMLElement>) => {
              if (!canTake(event, entry.id)) return;
              event.preventDefault();
              event.stopPropagation();
              setIsFileOver(false);
              setDropOn(entry.id);
            },
            onDragLeave: () => {
              setDropOn((was) => (was === entry.id ? null : was));
            },
            onDrop: (event: DragEvent<HTMLElement>) => {
              event.stopPropagation();
              take(event, entry.id);
            },
          }
        : {}),
      onDoubleClick: () => {
        open(entry);
      },
      onClick: (event) => {
        if (!hasFinePointer() && selected.length === 0) {
          open(entry);
          return;
        }
        if (multiple && (event.metaKey || event.ctrlKey)) {
          setAnchor(entry.id);
          select(
            selected.includes(entry.id)
              ? selected.filter((id) => id !== entry.id)
              : [...selected, entry.id],
          );
          return;
        }
        if (multiple && event.shiftKey && anchor !== null) {
          select(
            rangeBetween(
              shown.map((one) => one.id),
              anchor,
              entry.id,
            ),
          );
          return;
        }
        setAnchor(entry.id);
        select([entry.id]);
      },
    };
  };

  const VIEW_GLYPHS = { list: List, grid: GridSquares, columns: LayoutColumns } as const;
  const everyEntry = [...shown, ...(levels ?? []).flatMap((level) => level.entries)];
  const isEmpty = !loading && error === undefined && shown.length === 0;

  return (
    <section
      aria-label={label}
      className={cn(
        "@container flex min-h-0 flex-col overflow-clip rounded-[calc(64px*var(--round))] border border-border bg-raised [.v-card-body_&]:rounded-(--r) [.v-card-body_&]:border-0 [.v-card-body_&]:bg-transparent",
        height === "fill" ? "h-full min-h-[36rem]" : "h-[32rem]",
        className,
      )}
    >
      <div className="sticky top-0 z-10 flex shrink-0 items-center gap-2 border-b border-border bg-raised px-2 py-1.5">
        <div className="flex shrink-0 items-center">
          <Button
            variant="ghost"
            size="sm"
            icon={ArrowLeft}
            label={labels.back}
            disabled={past.length === 0}
            onClick={back}
          />
          <Button
            variant="ghost"
            size="sm"
            icon={ArrowRight}
            label={labels.forward}
            disabled={ahead.length === 0}
            onClick={forward}
          />
        </div>
        <Breadcrumbs
          label={label}
          crumbs={trail}
          onNavigate={go}
          start={
            places === undefined || places.length === 0 ? undefined : (
              <FilePlaces
                label={labels.places}
                places={places}
                current={trail.map((crumb) => crumb.value)}
                onNavigate={go}
              />
            )
          }
          className="min-w-0 flex-1"
        />
        {onSearchChange === undefined ? null : (
          <div className="hidden w-52 shrink-0 @lg:block @4xl:w-60">
            <Input
              size="sm"
              icon={Search}
              type="search"
              aria-label={labels.search}
              placeholder={labels.searchHint ?? labels.search}
              value={search ?? ""}
              onValueChange={(value) => {
                onSearchChange(value);
              }}
              className="w-full"
            />
          </div>
        )}
        {chosen.length > 0 && selectionActions !== undefined ? (
          <div className="flex shrink-0 items-center gap-1.5">
            <div className="flex h-8 items-center gap-1 rounded-[calc(32px*var(--round))] bg-primary/12 ps-3 pe-1 text-sm">
              <span className="font-medium whitespace-nowrap text-primary tabular-nums">
                {labels.selected(chosen.length)}
              </span>
              {multiple && chosen.length < shown.length ? (
                <Button
                  variant="link"
                  size="xs"
                  className="ms-1"
                  onClick={() => {
                    select(shown.map((entry) => entry.id));
                  }}
                >
                  {labels.selectAll(shown.length)}
                </Button>
              ) : null}
              <Button
                variant="ghost"
                size="xs"
                icon={X}
                label={labels.clear}
                onClick={() => {
                  select([]);
                }}
              />
            </div>
            {selectionActions(chosen)}
          </div>
        ) : actions === undefined ? null : (
          <div className="flex shrink-0 items-center gap-1.5">{actions}</div>
        )}
        {offered.length < 2 ? null : (
          <ToggleGroup
            label={labels.views}
            look="tools"
            size="sm"
            value={view}
            onValueChange={(next) => {
              const found = offered.find((one) => one === next);
              if (found !== undefined) chooseView(found);
            }}
          >
            {offered.map((one) => (
              <Toggle key={one} value={one} icon={VIEW_GLYPHS[one]} label={labels[one]} />
            ))}
          </ToggleGroup>
        )}
        {hasInspector ? (
          <Button
            variant="ghost"
            size="sm"
            icon={PanelRight}
            label={labels.inspector}
            pressed={inspectorOpen}
            className="hidden @2xl:inline-flex"
            onClick={toggleInspector}
          />
        ) : null}
      </div>
      <div className="flex min-h-0 flex-1">
        <ContextMenuRoot disabled={menuOf === undefined}>
          <ContextMenuTrigger
            className="flex min-w-0 flex-1"
            onContextMenu={(event) => {
              const hit =
                event.target instanceof Element ? event.target.closest("[data-entry]") : null;
              const id = hit?.getAttribute("data-entry");
              const entry = everyEntry.find((one) => one.id === id);

              if (entry === undefined) {
                event.preventBaseUIHandler();
                return;
              }

              setPointed(entry);
              if (!chosen.some((one) => one.id === entry.id)) select([entry.id]);
            }}
          >
            <div
              ref={body}
              aria-busy={loading || undefined}
              className="relative flex min-w-0 flex-1 flex-col overflow-auto select-none"
              onKeyDown={onKeyDown}
              onPointerDown={marquee.onPointerDown}
              onPointerMove={marquee.onPointerMove}
              onPointerUp={marquee.onPointerUp}
              onPointerCancel={marquee.onPointerCancel}
              onDragOver={(event) => {
                if (onDropFiles === undefined || !event.dataTransfer.types.includes("Files"))
                  return;
                event.preventDefault();
                setIsFileOver(true);
              }}
              onDragLeave={(event) => {
                if (
                  !(event.relatedTarget instanceof Node) ||
                  !event.currentTarget.contains(event.relatedTarget)
                )
                  setIsFileOver(false);
              }}
              onDrop={(event) => {
                if (onDropFiles !== undefined && event.dataTransfer.types.includes("Files"))
                  take(event, current);
              }}
            >
              {marquee.box === null ? null : (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute z-2 rounded-sm border border-accent bg-accent/12"
                  style={marquee.box}
                />
              )}
              {isFileOver ? (
                <span className="pointer-events-none absolute inset-2 z-2 flex items-center justify-center gap-2 rounded-tile border-2 border-dashed border-accent bg-accent/8 text-sm font-medium text-accent">
                  <Icon of={FileArrowUp} size={16} />
                  {labels.dropToUpload}
                </span>
              ) : null}
              {error === undefined ? null : (
                <div className="flex min-h-full items-center justify-center p-6">{error}</div>
              )}
              {loading ? <Spinner center="area" size="sm" label={labels.loading} /> : null}
              {isEmpty
                ? (empty ?? (
                    <EmptyState
                      icon={FolderOpen}
                      title={labels.empty}
                      detail={labels.emptyDetail}
                      size="compact"
                      className="m-auto"
                    />
                  ))
                : null}
              {loading || error !== undefined || isEmpty ? null : view === "grid" ? (
                <FileGrid entries={shown} labels={labels} entryProps={entryProps} menuOf={menuOf} />
              ) : view === "columns" ? (
                <FileColumns
                  entries={shown}
                  labels={labels}
                  entryProps={entryProps}
                  menuOf={menuOf}
                  above={(levels ?? []).map((level) => ({
                    ...level,
                    entries: sortEntries(level.entries, sort),
                  }))}
                  current={current}
                  onNavigate={go}
                />
              ) : (
                <FileList
                  label={label}
                  entries={shown}
                  labels={labels}
                  entryProps={entryProps}
                  menuOf={menuOf}
                  columns={columns}
                  sort={sort}
                  onSortChange={setSort}
                />
              )}
            </div>
          </ContextMenuTrigger>
          <DropdownPopup>{pointed === null ? null : menuOf?.(pointed)}</DropdownPopup>
        </ContextMenuRoot>
        {hasInspector && inspectorOpen ? (
          <FileInspector
            chosen={chosen}
            here={
              here ?? {
                id: current,
                name: trail[trail.length - 1]?.label ?? "",
                kind: "folder",
              }
            }
            count={entries.length}
            labels={labels}
          >
            {inspect?.(chosen)}
          </FileInspector>
        ) : null}
      </div>
      {footer === undefined ? null : (
        <div className="flex shrink-0 items-center gap-2 border-t border-border px-3 py-2">
          {footer}
        </div>
      )}
    </section>
  );
};

FileManager.displayName = "FileManager";

export { FileManager };
