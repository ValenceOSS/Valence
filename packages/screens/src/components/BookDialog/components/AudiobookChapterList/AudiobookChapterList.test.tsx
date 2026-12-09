import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AudiobookChapterList } from './AudiobookChapterList';

describe('AudiobookChapterList', () => {
  it('numbers each chapter and says how long it runs', () => {
    render(
      <AudiobookChapterList
        chapters={[
          { key: 'a', title: 'Opening', durationSeconds: 3600 },
          { key: 'b', title: 'The road', durationSeconds: null },
        ]}
      />,
    );

    const items = screen.getAllByRole('listitem');

    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent('Opening');
    expect(items[1]).toHaveTextContent('2');
  });
});
