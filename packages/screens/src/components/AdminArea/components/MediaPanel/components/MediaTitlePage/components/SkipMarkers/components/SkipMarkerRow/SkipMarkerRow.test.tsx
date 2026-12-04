import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { SegmentMarker } from '@ValenceContracts/schemas/SegmentMarker';
import { SkipMarkerRow } from './SkipMarkerRow';

const aRow = (marker: SegmentMarker, isEditing = false) => {
  const onEdit = vi.fn();

  render(
    <ul>
      <SkipMarkerRow
        marker={marker}
        chapters={[]}
        isEpisode={false}
        isEditing={isEditing}
        isBusy={false}
        onEdit={onEdit}
        onCancel={vi.fn()}
        onSave={vi.fn()}
        onClear={vi.fn()}
      />
    </ul>,
  );

  return onEdit;
};

describe('SkipMarkerRow', () => {
  it('says detection found a marker it heard', () => {
    aRow({
      kind: 'intro',
      detected: { startSeconds: 30, endSeconds: 90, origin: 'fingerprint' },
      manual: null,
      isTurnedOff: false,
    });

    expect(screen.getByText('0:30 to 1:30')).toBeInTheDocument();
    expect(screen.getByText('Detected')).toBeInTheDocument();
  });

  it('says a marker was turned off, and what detection found beneath it', () => {
    aRow({
      kind: 'credits',
      detected: { startSeconds: 1300, endSeconds: 1400, origin: 'chapter' },
      manual: null,
      isTurnedOff: true,
    });

    expect(screen.getByText('Turned off, nothing is skipped')).toBeInTheDocument();
    expect(screen.getByText('Detection found 21:40 to 23:20')).toBeInTheDocument();
    expect(screen.getByText('From chapters')).toBeInTheDocument();
  });

  it('opens its editor', async () => {
    const user = userEvent.setup();
    const onEdit = aRow({ kind: 'recap', detected: null, manual: null, isTurnedOff: false });

    await user.click(screen.getByRole('button', { name: 'Change Recap' }));

    expect(onEdit).toHaveBeenCalled();
  });

  it('starts its editor from where the marker runs now', () => {
    aRow(
      {
        kind: 'intro',
        detected: { startSeconds: 30, endSeconds: 90, origin: 'imported' },
        manual: { startSeconds: 31.5, endSeconds: 88 },
        isTurnedOff: false,
      },
      true,
    );

    expect(screen.getByLabelText('Marker starts at')).toHaveValue('0:31.5');
    expect(screen.getByLabelText('Marker ends at')).toHaveValue('1:28');
    expect(screen.queryByRole('button', { name: 'Change Intro' })).not.toBeInTheDocument();
  });
});
