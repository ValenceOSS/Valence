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
});
