import type { RowData } from "@tanstack/react-table";
import type { ReactNode } from "react";
import { MoreHorizontal } from "@keyline-icons/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { ButtonMenu } from "@ValenceLabs/core/components/ButtonMenu/ButtonMenu";
import type { DataTableColumn } from "@ValenceLabs/core/components/DataTable/DataTable.types";

/**
 * A last column holding each row's own menu of actions, named after the row it acts on.
 *
 * @param nameOf - What the row is called.
 * @param menuOf - The row's menu, or null where it has none.
 * @param labelOf - What its button is called, when not "Actions for" the row's name.
 * @returns The column.
 */
const rowActionsColumn = <Row extends RowData>(
  nameOf: (row: Row) => string,
  menuOf: (row: Row) => ReactNode,
  labelOf?: (row: Row) => string,
): DataTableColumn<Row> => ({
  id: "actions",
  header: "",
  size: 52,
  enableSorting: false,
  enableHiding: false,
  enableResizing: false,
  meta: { center: true },
  cell: ({ row }) => {
    const menu = menuOf(row.original);
    return menu === null ? null : (
      <Button
        variant="ghost"
        size="xs"
        icon={MoreHorizontal}
        label={
          labelOf === undefined ? `Actions for ${nameOf(row.original)}` : labelOf(row.original)
        }
      >
        <ButtonMenu>{menu}</ButtonMenu>
      </Button>
    );
  },
});

export { rowActionsColumn };
