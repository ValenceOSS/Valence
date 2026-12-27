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

  it('leads with something of its own, such as an avatar', () => {
    render(<ListRow title="Amara" description="Guest" media={<span>A</span>} />);
    expect(screen.getByText('A').parentElement?.nextElementSibling).toHaveTextContent('Amara');
  });

  it('keeps its controls beside the words when inline, however narrow', () => {
    const { container } = render(
      <ListRow title="Amara" inline>
        <button type="button">More</button>
      </ListRow>,
    );
    expect(container.firstElementChild?.className).not.toContain('flex-wrap');
    expect(screen.getByRole('group').className).not.toContain('justify-stretch');
  });

  it('sets what says more about it beside its title, outside the name its controls take', () => {
    render(
      <ListRow title="Language" info={<span>i</span>}>
        <button type="button">English</button>
      </ListRow>,
    );
    expect(screen.getByText('Language').nextElementSibling).toHaveTextContent('i');
    expect(screen.getByRole('group', { name: 'Language' })).toBeInTheDocument();
  });
});
