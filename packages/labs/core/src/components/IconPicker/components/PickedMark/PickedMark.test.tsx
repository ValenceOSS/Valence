import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { iconByName } from '@ValenceLabs/core/components/IconPicker/iconByName';
import { PickedMark } from './PickedMark';

describe('PickedMark', () => {
  it('draws an empty mark when nothing is picked', () => {
    const { container } = render(<PickedMark value={null} />);
    expect(container.querySelector('span[aria-hidden="true"]')).toBeEmptyDOMElement();
  });

  it('draws a picked emoji', () => {
    const { getByText } = render(<PickedMark value={{ kind: 'emoji', emoji: '🎬' }} />);
    expect(getByText('🎬')).toBeInTheDocument();
  });

  it('draws a picked icon', () => {
    const [name = ''] = iconByName.keys();
    const { container } = render(<PickedMark value={{ kind: 'icon', name, colour: 'red' }} />);
    expect(container.querySelector('svg')).toBeInTheDocument();
  });
});
