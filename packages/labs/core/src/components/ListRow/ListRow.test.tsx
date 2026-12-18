import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ListRow } from './ListRow';

describe('ListRow', () => {
  it('says a setting and holds its control', () => {
    render(
      <ListRow title="Autoplay" description="Start the next episode on its own">
        <button type="button" role="switch" aria-checked="false">
          On
        </button>
      </ListRow>,
    );
    expect(screen.getByText('Autoplay')).toBeInTheDocument();
    expect(screen.getByText('Start the next episode on its own')).toBeInTheDocument();
    expect(screen.getByRole('switch')).toBeInTheDocument();
  });
});
