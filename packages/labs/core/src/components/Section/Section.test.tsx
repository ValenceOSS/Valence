import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Section } from './Section';

describe('Section', () => {
  it('is a part named by its heading, with its actions', () => {
    render(
      <Section title="Libraries" actions={<button type="button">Add</button>}>
        Films
      </Section>,
    );
    expect(screen.getByRole('region', { name: 'Libraries' })).toHaveTextContent('Films');
    expect(screen.getByRole('heading', { name: 'Libraries' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add' })).toBeInTheDocument();
  });
  it('sits as a quiet part or a shelf, inset or not, with tabs', () => {
    for (const size of ['quiet', 'shelf'] as const)
      for (const inset of [false, true]) {
        const { unmount } = render(
          <Section title="Recently added" size={size} inset={inset} tabs={<span>Tabs</span>}>
            Films
          </Section>,
        );
        expect(screen.getByRole('region', { name: 'Recently added' })).toHaveTextContent('Tabs');
        unmount();
      }
    render(<Section title="Bare">Films</Section>);
    expect(screen.getByText('Films')).toBeInTheDocument();
  });

  it('puts its actions at the end of its tabs, where it has tabs', () => {
    render(
      <Section title="Plugins" tabs={<span>Installed</span>} actions={<button>Install</button>}>
        Films
      </Section>,
    );

    const tabRow = screen.getByText('Installed').parentElement?.parentElement;

    expect(tabRow).toContainElement(screen.getByRole('button', { name: 'Install' }));
  });
});
