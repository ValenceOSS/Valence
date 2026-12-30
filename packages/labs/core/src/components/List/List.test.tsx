import { ListHeading } from '@ValenceLabs/core/components/ListHeading/ListHeading';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ListRow } from '@ValenceLabs/core/components/ListRow/ListRow';
import { List } from './List';

describe('List', () => {
  it('holds its rows', () => {
    render(
      <List>
        <ListRow title="Autoplay" />
        <ListRow title="Subtitles" />
      </List>,
    );
    expect(screen.getByText('Autoplay')).toBeInTheDocument();
    expect(screen.getByText('Subtitles')).toBeInTheDocument();
  });

  it('lines a heading up with the rows when inset', () => {
    render(
      <List inset>
        <ListHeading>Home</ListHeading>
        <ListRow title="Films" />
      </List>,
    );
    expect(screen.getByText('Home')).toHaveClass('v-list-heading');
    expect(screen.getByText('Home').parentElement).toHaveClass(
      'data-inset:[&>.v-list-heading]:px-4',
    );
  });
});
