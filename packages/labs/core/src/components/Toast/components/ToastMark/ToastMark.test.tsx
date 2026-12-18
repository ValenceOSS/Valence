import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ToastMark } from './ToastMark';

describe('ToastMark', () => {
  it.each(['working', 'worked', 'failed', 'warning', 'info'] as const)(
    'draws a %s mark, hidden from readers',
    (tone) => {
      const { container } = render(<ToastMark tone={tone} />);
      expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
    },
  );
});
