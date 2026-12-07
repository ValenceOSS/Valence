import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SkipMarkerEditor } from './SkipMarkerEditor';
import type { SkipMarkerEditorProps } from './SkipMarkerEditor.types';

const anEditor = (props: Partial<SkipMarkerEditorProps> = {}) => {
  const handlers = { onSave: vi.fn(), onClear: vi.fn(), onCancel: vi.fn() };

  render(
    <SkipMarkerEditor
      span={null}
      chapters={[]}
      isEpisode={false}
      hasOverride={false}
      isBusy={false}
      {...handlers}
      {...props}
    />,
  );

  return handlers;
};

describe('SkipMarkerEditor', () => {
  it('saves a stretch typed to the tenth of a second', async () => {
    const user = userEvent.setup({ delay: null });
    const { onSave } = anEditor();

    await user.type(screen.getByLabelText('Marker starts at'), '1:02.3');

    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();

    await user.type(screen.getByLabelText('Marker ends at'), '2:30');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(onSave).toHaveBeenCalledWith({ startSeconds: 62.3, endSeconds: 150 }, false);
  });

  it('will not save a stretch that ends before it starts', async () => {
    const user = userEvent.setup({ delay: null });
    const { onCancel } = anEditor({ span: { startSeconds: 90, endSeconds: 30 } });

    expect(
      screen.getByText('Write times like 1:23 or 1:02:03, each ending after it starts.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(onCancel).toHaveBeenCalled();
  });

  it('fills a marker from one of the file’s chapters', async () => {
    const user = userEvent.setup({ delay: null });
    const { onSave } = anEditor({
      chapters: [
        { title: 'Prologue', startSeconds: 0, endSeconds: 95 },
        { title: 'Opening', startSeconds: 95, endSeconds: 185.5 },
      ],
    });

    await user.click(screen.getByRole('button', { name: 'Fill from a chapter' }));
    await user.click(await screen.findByRole('menuitemradio', { name: 'Opening, 1:35 to 3:05.5' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(onSave).toHaveBeenCalledWith({ startSeconds: 95, endSeconds: 185.5 }, false);
  });

  it('turns a marker off across a season, or gives it back to detection', async () => {
    const user = userEvent.setup({ delay: null });
    const { onSave, onClear } = anEditor({
      span: { startSeconds: 0, endSeconds: 45 },
      isEpisode: true,
      hasOverride: true,
    });

    await user.click(screen.getByRole('checkbox', { name: /Every episode of this season/u }));
    await user.click(screen.getByRole('button', { name: 'Turn off' }));
    await user.click(screen.getByRole('button', { name: 'Go back to detection' }));

    expect(onSave).toHaveBeenCalledWith(null, true);
    expect(onClear).toHaveBeenCalledWith(true);
  });

  it('offers neither the season nor detection where there is none to go back to', () => {
    anEditor();

    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Go back to detection' })).not.toBeInTheDocument();
  });
});
