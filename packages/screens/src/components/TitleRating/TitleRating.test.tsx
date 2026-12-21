import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TitleRating } from './TitleRating';

describe('TitleRating', () => {
  it("shows a certificate as its board's own mark, said with the board's name", () => {
    render(<TitleRating certification="15" region="GB" />);

    const mark = screen.getByRole('img', { name: 'Rated 15 by the BBFC' });

    expect(mark.tagName).toBe('IMG');
    expect(mark).toHaveAttribute('src', expect.stringContaining('bbfc-15'));
  });

  it('finds the mark for a certificate whose name has more than one part', () => {
    render(<TitleRating certification="PG-13" region="US" />);

    expect(screen.getByRole('img', { name: 'Rated PG-13 by the MPA' })).toHaveAttribute(
      'src',
      expect.stringContaining('mpa-pg-13'),
    );
  });

  it('writes a certificate out where its board issues no mark for it', () => {
    render(<TitleRating certification="16" region="IE" />);

    expect(screen.getByRole('img', { name: 'Rated 16 by the IFCO' })).toHaveTextContent('16');
  });

  it('writes a certificate out from a board it does not know, never borrowing another mark', () => {
    render(<TitleRating certification="12" region="ZZ" className="ms-2" />);

    const written = screen.getByRole('img', { name: 'Rated 12' });

    expect(written).toHaveTextContent('12');
    expect(written).toHaveClass('ms-2');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(TitleRating.displayName).toBe('TitleRating');
  });
});
