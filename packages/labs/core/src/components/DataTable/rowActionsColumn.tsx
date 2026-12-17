import type { RowData } from '@tanstack/react-table';
import type { ReactNode } from 'react';
import { MoreHorizontal } from '@keyline-icons/react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { ButtonMenu } from '@ValenceLabs/core/components/ButtonMenu/ButtonMenu';
import type { DataTableColumn } from './DataTable.types';

/** A last column holding each row's own menu of actions, named after the row it acts on. */
const rowActionsColumn = <Row extends RowData>(
  nameOf: (row: Row) => string,
  menuOf: (row: Row) => ReactNode,
): DataTableColumn<Row> => ({
  id: 'actions',
  header: '',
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
        label={`Actions for ${nameOf(row.original)}`}
      >
        <ButtonMenu>{menu}</ButtonMenu>
      </Button>
    );
  },
});

export { rowActionsColumn };
