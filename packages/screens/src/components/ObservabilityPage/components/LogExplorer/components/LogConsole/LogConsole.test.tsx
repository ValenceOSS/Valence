import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { LogRecord } from '@ValenceContracts/schemas/Log';
import { LogConsole } from './LogConsole';

const aRecord = (change: Partial<LogRecord> = {}): LogRecord => ({
  id: 'one',
  atMs: new Date(2026, 8, 21, 14, 3, 9).getTime(),
  level: 'info',
  source: 'scanner',
  message: 'Scanned the films',
  detail: null,
  count: 1,
  context: {
    jobId: null,
    jobKind: null,
    libraryId: null,
    mediaId: null,
    sessionId: null,
    requestId: null,
  },
  ...change,
});

describe('LogConsole', () => {
  it('prints each line numbered, with its level, where it came from and what it said', () => {
    const { container } = render(
      <LogConsole records={[aRecord(), aRecord({ id: 'two' })]} isWrapped={false} />,
    );

    expect(screen.getByLabelText('Console')).toBeInTheDocument();
    expect(container).toHaveTextContent('2');
    expect(container).toHaveTextContent(/INFO\s+scanner\s+Scanned the films/u);
  });

  it('marks every line of a warning and an error, and nothing else', () => {
    const { container } = render(
      <LogConsole
        records={[
          aRecord({ id: 'i', message: 'fine' }),
          aRecord({ id: 'w', level: 'warn', message: 'slow\nstill slow' }),
          aRecord({ id: 'e', level: 'error', message: 'broke' }),
        ]}
        isWrapped={false}
      />,
    );

    expect(container.querySelectorAll('[data-marked]')).toHaveLength(3);
  });

  it('wraps long lines only where asked to', () => {
    const { container, rerender } = render(<LogConsole records={[aRecord()]} isWrapped={false} />);

    expect(container.querySelector('[data-wrap]')).toBeNull();

    rerender(<LogConsole records={[aRecord()]} isWrapped />);

    expect(container.querySelector('[data-wrap]')).not.toBeNull();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(LogConsole.displayName).toBe('LogConsole');
  });
});
