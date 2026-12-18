import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { iconByName } from '@ValenceLabs/core/components/IconPicker/iconByName';
import { PickerLook } from '@ValenceLabs/core/components/IconPicker/PickerLook';
import { PickerCell } from './PickerCell';

describe('PickerCell', () => {
  it('draws an emoji, pressed when it is the one chosen', () => {
    render(
      <PickerLook value={{ kind: 'emoji', colour: 'red', chosen: '🎬' }}>
        <PickerCell
          emoji={{ emoji: '🎬', label: 'Clapper board', isActive: false }}
          aria-label="Clapper board"
        />
      </PickerLook>,
    );
    expect(screen.getByRole('button', { name: 'Clapper board' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('draws an icon in the chosen colour', () => {
    const [name = ''] = iconByName.keys();
    const { container } = render(
      <PickerLook value={{ kind: 'icons', colour: 'red', chosen: null }}>
        <PickerCell emoji={{ emoji: name, label: name, isActive: false }} aria-label={name} />
      </PickerLook>,
    );
    expect(container.querySelector('svg')).toHaveStyle({ color: 'rgb(255, 0, 0)' });
  });
});
