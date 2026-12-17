import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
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

describe('TabPanel', () => {
  it('is named by its tab', () => {
    render(<Shelf />);
    expect(screen.getByRole('tabpanel', { name: 'Films' })).toHaveTextContent('All films');
  });
});
