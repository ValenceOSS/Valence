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

describe('Tab', () => {
  it('says whether it is the one chosen', () => {
    render(<Shelf />);
    expect(screen.getByRole('tab', { name: 'Films' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Shows' })).toHaveAttribute('aria-selected', 'false');
  });
});
