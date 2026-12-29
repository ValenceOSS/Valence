import type { RowData } from '@tanstack/react-table';
import { rowActionsColumn } from '@ValenceLabs/core/components/DataTable/rowActionsColumn';
import type { DataTableColumn } from '@ValenceLabs/core/components/DataTable/DataTable.types';
import { GroupedMenuItems } from '@ValenceScreens/components/GroupedMenu/components/GroupedMenuItems/GroupedMenuItems';
import type { MenuGroup } from '@ValenceScreens/components/GroupedMenu/GroupedMenu.types';
import { say } from '@ValenceI18n/say';

/**
 * A last table column holding each row's own menu of actions in their groups, named after the row.
 *
 * @param nameOf - What the row is called.
 * @param groupsOf - The row's choices, or null where it has none.
 * @returns The column.
 */
const groupedMenuColumn = <Row extends RowData>(
  nameOf: (row: Row) => string,
  groupsOf: (row: Row) => MenuGroup[] | null,
): DataTableColumn<Row> =>
  rowActionsColumn(
    nameOf,
    (row) => {
      const groups = groupsOf(row);

      return groups === null ? null : <GroupedMenuItems groups={groups} />;
    },
    (row) => say('common.actionsForName', { name: nameOf(row) }),
  );

export { groupedMenuColumn };
