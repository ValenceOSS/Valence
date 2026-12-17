import { describe, expect, it } from 'vitest';
import { rowActionsColumn } from './rowActionsColumn';

describe('rowActionsColumn', () => {
  it('is a fixed last column that cannot be sorted, hidden or resized', () => {
    const column = rowActionsColumn<{ title: string }>(
      (r) => r.title,
      () => null,
    );
    expect(column).toMatchObject({
      id: 'actions',
      enableSorting: false,
      enableHiding: false,
      enableResizing: false,
    });
  });
});
