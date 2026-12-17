import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Tab } from '@ValenceLabs/core/components/Tab/Tab';
import { TabList } from '@ValenceLabs/core/components/TabList/TabList';
import { TabPanel } from '@ValenceLabs/core/components/TabPanel/TabPanel';
import { Tabs } from '@ValenceLabs/core/components/Tabs/Tabs';

const Shelf = ({ onValueChange }: { onValueChange?: (value: string) => void }) => (
  <Tabs defaultValue="films" onValueChange={onValueChange}>
    <TabList label="Library">
      <Tab value="films">Films</Tab>
      <Tab value="shows">Shows</Tab>
    </TabList>
    <TabPanel value="films">All films</TabPanel>
    <TabPanel value="shows">All shows</TabPanel>
  </Tabs>
);
Shelf.displayName = 'Shelf';

describe('Tabs', () => {
  it('shows the panel of the tab chosen', async () => {
    const onValueChange = vi.fn();
    render(<Shelf onValueChange={onValueChange} />);
    expect(screen.getByRole('tabpanel')).toHaveTextContent('All films');
    await userEvent.click(screen.getByRole('tab', { name: 'Shows' }));
    expect(onValueChange).toHaveBeenCalledWith('shows');
    expect(screen.getByRole('tabpanel', { name: 'Shows' })).toHaveTextContent('All shows');
  });
});
