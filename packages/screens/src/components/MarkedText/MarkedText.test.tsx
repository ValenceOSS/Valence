import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { MarkedText } from './MarkedText';

describe('MarkedText', () => {
  it('draws bold, italic, underlined, struck-through words and code', () => {
    const { container } = render(<MarkedText text="**a** *b* __c__ ~~d~~ `e`" />);

    expect(container.querySelector('strong')).toHaveTextContent('a');
    expect(container.querySelector('em')).toHaveTextContent('b');
    expect(container.querySelector('u')).toHaveTextContent('c');
    expect(container.querySelector('s')).toHaveTextContent('d');
    expect(container.querySelector('code')).toHaveTextContent('e');
  });

  it('draws markup that was typed as the words it is, never as markup', () => {
    const { container } = render(
      <MarkedText text={'<img src=x onerror="alert(1)"><script>alert(1)</script>'} />,
    );

    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('script')).toBeNull();
    expect(container).toHaveTextContent('<img src=x onerror="alert(1)"><script>alert(1)</script>');
  });

  it('links a web address, opening it in a new tab', () => {
    render(<MarkedText text="See https://example.org/notes" />);

    const link = screen.getByRole('link', {
      name: 'https://example.org/notes(opens in a new tab)',
    });

    expect(link).toHaveAttribute('href', 'https://example.org/notes');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('says where a link goes when its words say something else', async () => {
    render(<MarkedText text="[the bank](https://elsewhere.example/login)" />);

    await userEvent
      .setup()
      .hover(screen.getByRole('link', { name: 'the bank(opens in a new tab)' }));

    expect(await screen.findByText('https://elsewhere.example/login')).toBeInTheDocument();
  });

  it('makes no link of an address that is not a web page', () => {
    render(<MarkedText text="[x](javascript:alert(1))" />);

    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('quotes a line and lists items, keeping an empty line between', () => {
    const { container } = render(<MarkedText text={'> quoted\n- item\n\nend'} />);
    const lines = container.firstElementChild?.children ?? [];

    expect(lines[0]).toHaveClass('border-s-2');
    expect(lines[1]).toHaveClass('ps-4');
    expect(lines).toHaveLength(4);
  });

  it('sets a display name so devtools can identify it', () => {
    expect(MarkedText.displayName).toBe('MarkedText');
  });
});
