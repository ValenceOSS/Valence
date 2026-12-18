import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { DropdownItem } from '@ValenceLabs/core/components/DropdownItem/DropdownItem';
import { DataTable } from './DataTable';
import type { DataTableColumn } from './DataTable.types';
import { rowActionsColumn } from './rowActionsColumn';

type Film = { id: string; title: string; year: number };

const rows: Film[] = [
  { id: 'heat', title: 'Heat', year: 1995 },
  { id: 'arrival', title: 'Arrival', year: 2016 },
  { id: 'alien', title: 'Alien', year: 1979 },
];

const columns: DataTableColumn<Film>[] = [
  { accessorKey: 'title', header: 'Title' },
  { accessorKey: 'year', header: 'Year' },
];

const titles = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[0]?.textContent ?? '');

describe('DataTable', () => {
  it('lays out its rows under a named table', () => {
    render(<DataTable label="Films" columns={columns} rows={rows} getRowId={(r) => r.id} />);
    expect(screen.getByRole('table', { name: 'Films' })).toBeInTheDocument();
    expect(titles()).toEqual(['Heat', 'Arrival', 'Alien']);
  });

  it('sorts a number column largest first, then smallest', async () => {
    render(<DataTable label="Films" columns={columns} rows={rows} getRowId={(r) => r.id} />);
    await userEvent.click(screen.getByRole('button', { name: /Year/u }));
    expect(titles()).toEqual(['Arrival', 'Heat', 'Alien']);
    await userEvent.click(screen.getByRole('button', { name: /Year/u }));
    expect(titles()).toEqual(['Alien', 'Heat', 'Arrival']);
  });

  it('finds rows by what they say', async () => {
    render(
      <DataTable
        label="Films"
        columns={columns}
        rows={rows}
        getRowId={(r) => r.id}
        search
        searchLabel="Search films"
      />,
    );
    await userEvent.type(screen.getByLabelText('Search films'), 'ar');
    expect(titles()).toEqual(['Arrival']);
  });

  it('opens a row', async () => {
    const onChooseRow = vi.fn();
    render(
      <DataTable
        label="Films"
        columns={columns}
        rows={rows}
        getRowId={(r) => r.id}
        onChooseRow={onChooseRow}
      />,
    );
    await userEvent.click(screen.getByText('Heat'));
    expect(onChooseRow).toHaveBeenCalledWith(rows[0]);
  });

  it('shows what to say when there are no rows', () => {
    render(<DataTable label="Films" columns={columns} rows={[]} empty="No films yet" />);
    expect(screen.getByText('No films yet')).toBeInTheDocument();
  });

  it('acts on ticked rows', async () => {
    render(
      <DataTable
        label="Films"
        columns={columns}
        rows={rows}
        getRowId={(r) => r.id}
        getRowName={(r) => r.title}
        selectable
        selectionActions={(picked) => <span>{picked.length} to delete</span>}
      />,
    );
    await userEvent.click(screen.getByRole('checkbox', { name: /Heat/u }));
    expect(screen.getByRole('toolbar', { name: '1 selected' })).toHaveTextContent('1 to delete');
  });

  it('gives each row its own menu', async () => {
    const onClick = vi.fn();
    const withActions = [
      ...columns,
      rowActionsColumn<Film>(
        (r) => r.title,
        () => <DropdownItem onClick={onClick}>Rename</DropdownItem>,
      ),
    ];
    render(<DataTable label="Films" columns={withActions} rows={rows} getRowId={(r) => r.id} />);
    await userEvent.click(screen.getByRole('button', { name: 'Actions for Arrival' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Rename' }));
    expect(onClick).toHaveBeenCalledOnce();
  });
});
