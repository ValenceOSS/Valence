import { ListFact } from "@ValenceLabs/core/components/ListFact/ListFact";
import { FileGlyph } from "@ValenceLabs/core/components/FileManager/components/FileGlyph/FileGlyph";
import type { FileInspectorProps } from "@ValenceLabs/core/components/FileManager/components/FileInspector/FileInspector.types";

/** The panel beside a folder telling about what is selected, or about the open folder when nothing is: a large picture, its name, and its details — the caller's where it gives them, otherwise its size, how much it holds and when it changed. */
const FileInspector = ({ chosen, here, count, labels, children }: FileInspectorProps) => {
  const only = chosen.length === 0 ? here : chosen.length === 1 ? chosen[0] : undefined;
  const isHere = chosen.length === 0;
  const facts = [
    ...(isHere ? [{ term: labels.holds, value: labels.items(count) }] : []),
    ...(only?.size === undefined ? [] : [{ term: labels.size, value: only.size }]),
    ...(only?.changed === undefined ? [] : [{ term: labels.changed, value: only.changed }]),
  ];

  return (
    <aside
      aria-label={labels.inspector}
      className="hidden w-64 shrink-0 flex-col overflow-y-auto border-s border-border @2xl:flex"
    >
      <div className="flex flex-col items-center gap-3 border-b border-border px-5 pt-6 pb-5">
        <span className="flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-tile bg-wash">
          {only === undefined ? (
            <span className="text-3xl font-semibold text-muted tabular-nums">{chosen.length}</span>
          ) : (
            <FileGlyph entry={only} size="xl" />
          )}
        </span>
        <span className="w-full text-center text-sm font-medium [overflow-wrap:anywhere] text-text">
          {only === undefined ? labels.selected(chosen.length) : only.name}
        </span>
      </div>
      {children ??
        (facts.length === 0 ? null : (
          <div className="flex flex-col px-5 py-4">
            {facts.map((fact) => (
              <ListFact key={fact.term} label={fact.term}>
                {fact.value}
              </ListFact>
            ))}
          </div>
        ))}
    </aside>
  );
};

FileInspector.displayName = "FileInspector";

export { FileInspector };
