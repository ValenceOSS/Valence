import { formatType } from "@ValenceLabsSite/lab/formatType";
import { useEffect, useState } from "react";
import { API, type Attr, type Prop } from "virtual:lab-api";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { Card } from "@ValenceLabs/core/components/Card/Card";
import { DataTable } from "@ValenceLabs/core/components/DataTable/DataTable";
import type { DataTableColumn } from "@ValenceLabs/core/components/DataTable/DataTable.types";
import { Kbd } from "@ValenceLabs/core/components/Kbd/Kbd";
import { Link } from "@ValenceLabs/core/components/Link/Link";
import "@ValenceLabsSite/styles/api.css";

const ROLE_OF_TAG: Readonly<Record<string, string>> = {
  BUTTON: "button",
  A: "link",
  SELECT: "combobox",
  TEXTAREA: "textbox",
  DIALOG: "dialog",
  NAV: "navigation",
  TABLE: "table",
};

type Seen = { id: string; role: string; element: string; aria: string; count: number };
const SOURCE = "https://github.com/ValenceOSS/Valence/blob/main/apps/labs/src/ui/";

type Key = { id: string; keys: string[]; does: string };

const KEYS: Readonly<Record<string, readonly [string[], string][]>> = {
  Menu: [
    [["Enter"], "Opens the menu from its trigger, or chooses the highlighted item"],
    [["Space"], "Opens the menu, or chooses the highlighted item"],
    [["↓"], "Opens the menu, or moves to the next item"],
    [["↑"], "Moves to the previous item"],
    [["Home"], "Moves to the first item"],
    [["End"], "Moves to the last item"],
    [["→"], "Opens a submenu"],
    [["←"], "Closes a submenu"],
    [["Esc"], "Closes the menu and returns focus to its trigger"],
    [["A–Z"], "Moves to the next item starting with that letter"],
  ],
  FileManager: [
    [["↓", "↑"], "Moves between entries, choosing the one moved to"],
    [["←", "→"], "Moves across a row of tiles, or up and into folders in columns"],
    [["Shift", "↓"], "Extends the choice to the entry moved to"],
    [["Home", "End"], "Moves to the first or last entry"],
    [["Enter"], "Opens the entry with focus"],
    [["Esc"], "Chooses nothing"],
  ],
  ContextMenu: [
    [["Shift", "F10"], "Opens the menu where focus is"],
    [["↓", "↑"], "Moves between items"],
    [["Enter"], "Chooses the highlighted item"],
    [["Esc"], "Closes the menu"],
  ],
  Select: [
    [["Enter", "Space"], "Opens the list, or chooses the highlighted option"],
    [["↓", "↑"], "Moves between options"],
    [["Home", "End"], "Moves to the first or last option"],
    [["Esc"], "Closes the list without choosing"],
    [["A–Z"], "Moves to the option starting with that letter"],
  ],
  Combobox: [
    [["↓"], "Opens the list, or moves to the next option"],
    [["↑"], "Moves to the previous option"],
    [["Enter"], "Chooses the highlighted option"],
    [["Esc"], "Closes the list, then clears the text"],
  ],
  Switch: [
    [["Space"], "Turns the switch on or off"],
    [["Enter"], "Turns the switch on or off"],
  ],
  Checkbox: [[["Space"], "Ticks or unticks the box"]],
  RadioGroup: [
    [["↓", "→"], "Chooses the next option"],
    [["↑", "←"], "Chooses the previous option"],
    [["Space"], "Chooses the focused option"],
  ],
  Slider: [
    [["→", "↑"], "Raises the value by one step"],
    [["←", "↓"], "Lowers the value by one step"],
    [["Shift", "→"], "Raises it by a large step"],
    [["Page Up", "Page Down"], "Raises or lowers it by a large step"],
    [["Home", "End"], "Sets the lowest or highest value"],
  ],
  Tabs: [
    [["→", "←"], "Moves to the next or previous tab"],
    [["Home", "End"], "Moves to the first or last tab"],
    [["Enter", "Space"], "Shows the focused tab when tabs need activating"],
  ],
  Toggle: [[["Space", "Enter"], "Presses or releases the toggle"]],
  ToggleGroup: [
    [["→", "←"], "Moves between toggles"],
    [["Space", "Enter"], "Presses the focused toggle"],
  ],
  Dialog: [
    [["Tab"], "Moves focus within the dialog only"],
    [["Esc"], "Closes the dialog and returns focus to what opened it"],
  ],
  AlertDialog: [
    [["Tab"], "Moves focus within the dialog only"],
    [["Esc"], "Cancels and closes the dialog"],
  ],
  Drawer: [
    [["Esc"], "Closes the drawer"],
    [["Tab"], "Moves focus within the drawer only"],
  ],
  Popover: [
    [["Enter", "Space"], "Opens the popover from its trigger"],
    [["Esc"], "Closes the popover and returns focus to the trigger"],
  ],
  PreviewCard: [
    [["Tab"], "Focusing the link opens the card after a delay"],
    [["Esc"], "Closes the card"],
  ],
  Tooltip: [
    [["Tab"], "Focusing the trigger shows the tooltip"],
    [["Esc"], "Hides the tooltip"],
  ],
  Collapsible: [[["Enter", "Space"], "Opens or closes the panel"]],
  NumberField: [[["↑", "↓"], "Raises or lowers the value"]],
  OTPField: [
    [["←", "→"], "Moves between characters"],
    [["Backspace"], "Clears a character and moves back"],
  ],
  ScrollArea: [[["↑", "↓", "Page Up", "Page Down"], "Scrolls the area when it has focus"]],
  Toast: [
    [["F6"], "Moves focus to the notifications"],
    [["Esc"], "Dismisses the focused notification"],
  ],
};

const words = (text: string) =>
  text === "" ? (
    <span className="api-none">—</span>
  ) : (
    <span>{text.split("`").map((bit, i) => (i % 2 === 1 ? <code key={i}>{bit}</code> : bit))}</span>
  );

const propColumns = (
  props: readonly Prop[],
  baseNote?: string,
): DataTableColumn<Prop & { id: string }>[] => [
  {
    accessorKey: "name",
    header: "Prop",
    size: 190,
    cell: ({ row }) => <code className="api-prop">{row.original.name}</code>,
  },
  {
    id: "marks",
    header: "",
    size: 90,
    cell: ({ row }) => (
      <span className="api-marks">
        {row.original.required ? (
          <Badge tone="pending" soft size="xs" icon={null}>
            Required
          </Badge>
        ) : null}
        {row.original.ours ? (
          <Badge tone="outline" size="xs">
            {baseNote ?? "Set by us"}
          </Badge>
        ) : null}
      </span>
    ),
  },
  {
    accessorKey: "type",
    header: "Type",
    size: 460,
    cell: ({ row }) => (
      <code className="api-type" data-long={row.original.type.length > 60 || undefined}>
        {row.original.type.length > 60 ? formatType(row.original.type) : row.original.type}
      </code>
    ),
  },
  {
    accessorKey: "fallback",
    header: "Default",
    size: 140,
    cell: ({ row }) =>
      row.original.fallback === "" ? (
        <span className="api-none">—</span>
      ) : (
        <code className="api-default">{row.original.fallback}</code>
      ),
  },
  ...(props.some((p) => p.about !== "")
    ? [
        {
          accessorKey: "about",
          header: "Description",
          size: 480,
          cell: ({ row }: { row: { original: Prop } }) => (
            <span className="api-desc">{words(row.original.about)}</span>
          ),
        },
      ]
    : []),
];

const attrColumns: DataTableColumn<Attr & { id: string }>[] = [
  {
    accessorKey: "name",
    header: "Attribute",
    size: 220,
    cell: ({ row }) => <code>{row.original.name}</code>,
  },
  {
    accessorKey: "about",
    header: "Description",
    size: 480,
    cell: ({ row }) => words(row.original.about),
  },
];

const seenColumns: DataTableColumn<Seen>[] = [
  {
    accessorKey: "role",
    header: "Role",
    size: 150,
    cell: ({ row }) => <code>{row.original.role}</code>,
  },
  {
    accessorKey: "element",
    header: "Element",
    size: 110,
    cell: ({ row }) => <code>{`<${row.original.element}>`}</code>,
  },
  {
    accessorKey: "aria",
    header: "ARIA attributes",
    size: 420,
    cell: ({ row }) => (
      <span className="api-attrs">
        {row.original.aria === "" ? (
          <span className="api-none">—</span>
        ) : (
          row.original.aria.split(" ").map((a) => <code key={a}>{a}</code>)
        )}
      </span>
    ),
  },
];

const keyColumns: DataTableColumn<Key>[] = [
  {
    accessorKey: "keys",
    header: "Keys",
    size: 200,
    cell: ({ row }) => (
      <span className="api-keys">
        {row.original.keys.map((k) => (
          <Kbd key={k} keys={k} />
        ))}
      </span>
    ),
  },
  { accessorKey: "does", header: "What it does", size: 480 },
];

const withIds = <T extends { name: string }>(rows: readonly T[]) =>
  rows.map((r) => ({ ...r, id: r.name }));

/** The page's components as reference: every prop each part takes, the Base UI part it's built on with that part's props and data attributes, and the roles, attributes and keys it gives assistive technology. */
const ApiReference = ({ of }: { of: readonly string[] }) => {
  const parts = of.flatMap((folder) => API[folder] ?? []);
  const spaces = [...new Set(parts.flatMap((p) => p.base.map((b) => b.part.split(".")[0] ?? "")))];
  const keys: Key[] = spaces.flatMap((space) =>
    (KEYS[space] ?? []).map(([k, does], i) => ({ id: `${space}-${i}`, keys: k, does })),
  );
  const [seen, setSeen] = useState<Seen[]>([]);
  useEffect(() => {
    const t = window.setTimeout(() => {
      const found = new Map<string, Seen>();
      document.querySelectorAll<HTMLElement>(".content .demo-stage *").forEach((el) => {
        const aria = el
          .getAttributeNames()
          .filter((a) => a.startsWith("aria-"))
          .sort();
        const role =
          el.getAttribute("role") ??
          (el.tagName === "INPUT"
            ? el.getAttribute("type") === "checkbox"
              ? "checkbox"
              : "textbox"
            : (ROLE_OF_TAG[el.tagName] ?? ""));
        if (role === "" && aria.length === 0) return;
        if (aria.includes("aria-hidden")) return;
        if (el.closest("[aria-hidden=true]") && !aria.includes("aria-hidden")) return;
        const id = `${role}|${el.tagName}|${aria.join(" ")}`;
        const was = found.get(id);
        if (was) was.count += 1;
        else
          found.set(id, {
            id,
            role: role === "" ? "—" : role,
            element: el.tagName.toLowerCase(),
            aria: aria.join(" "),
            count: 1,
          });
      });
      setSeen([...found.values()].sort((a, b) => a.role.localeCompare(b.role)));
    }, 400);
    return () => window.clearTimeout(t);
  }, []);
  if (parts.length === 0) return null;
  return (
    <section className="lab-section api-ref">
      <h2 id="api-reference">API reference</h2>
      <p className="note">
        Read from the components' own types and from Base UI's, so it changes as they do. Props
        marked "Set by us" are the ones our wrapper sets itself on the Base UI part; the rest pass
        straight through.
      </p>
      <div className="demos">
        {parts.map((part) => (
          <Card
            key={part.name}
            look="shell"
            title={part.name}
            padding="none"
            actions={
              <Link look="muted" href={`${SOURCE}${part.file}`}>
                Source
              </Link>
            }
          >
            <div className="api-part">
              {part.about === "" ? null : <p className="api-about">{words(part.about)}</p>}
              {part.props.length === 0 ? null : (
                <DataTable
                  label={`${part.name} props`}
                  columns={propColumns(part.props)}
                  rows={withIds(part.props)}
                  height="auto"
                  look="framed"
                  widths="fit"
                  search={part.props.length > 8}
                  searchLabel="Search props"
                />
              )}
              {part.base.map((b) => (
                <div key={b.part} className="api-base">
                  <h3>
                    <Badge tone="info" soft size="sm" icon={null}>
                      Base UI
                    </Badge>
                    <code>{b.part}</code>
                    {b.docs === "" ? null : (
                      <Link look="muted" href={b.docs} className="api-docs">
                        Base UI docs
                      </Link>
                    )}
                  </h3>
                  {b.about === "" ? null : <p className="api-about">{words(b.about)}</p>}
                  {b.props.length === 0 ? null : (
                    <DataTable
                      label={`${b.part} props`}
                      columns={propColumns(b.props)}
                      rows={withIds(b.props)}
                      height="auto"
                      look="framed"
                      widths="fit"
                      search={b.props.length > 8}
                      searchLabel="Search props"
                    />
                  )}
                  {b.data.length === 0 ? null : (
                    <DataTable
                      label={`${b.part} data attributes`}
                      columns={attrColumns}
                      rows={withIds(b.data)}
                      height="auto"
                      look="framed"
                      widths="fit"
                    />
                  )}
                </div>
              ))}
            </div>
          </Card>
        ))}
        <Card look="shell" title="Accessibility" padding="none">
          <div className="api-part">
            <p className="api-about">
              The roles and ARIA attributes this page's examples render, read from the page as it is
              now.
            </p>
            {seen.length === 0 ? null : (
              <DataTable
                label="Rendered roles and attributes"
                columns={seenColumns}
                rows={seen}
                height="auto"
                look="framed"
                widths="fit"
              />
            )}
            {keys.length === 0 ? null : (
              <>
                <h3>Keyboard</h3>
                <DataTable
                  label="Keyboard"
                  columns={keyColumns}
                  rows={keys}
                  height="auto"
                  look="framed"
                  widths="fit"
                />
              </>
            )}
          </div>
        </Card>
      </div>
    </section>
  );
};
ApiReference.displayName = "ApiReference";

export { ApiReference };
