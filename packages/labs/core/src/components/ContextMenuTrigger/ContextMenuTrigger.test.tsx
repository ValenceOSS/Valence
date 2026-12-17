import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DropdownItem } from '@ValenceLabs/core/components/DropdownItem/DropdownItem';
import { DropdownPopup } from '@ValenceLabs/core/components/DropdownPopup/DropdownPopup';
import { ContextMenuRoot } from '@ValenceLabs/core/components/ContextMenuRoot/ContextMenuRoot';
import { ContextMenuTrigger } from './ContextMenuTrigger';

describe('ContextMenuTrigger', () => {
  it('passes its own handlers on', () => {
    const onContextMenu = vi.fn();
    const onPointerDown = vi.fn();
    render(
      <ContextMenuRoot>
        <ContextMenuTrigger onContextMenu={onContextMenu} onPointerDown={onPointerDown}>
          Arrival
        </ContextMenuTrigger>
        <DropdownPopup>
          <DropdownItem>Mark as watched</DropdownItem>
        </DropdownPopup>
      </ContextMenuRoot>,
    );
    fireEvent.pointerDown(screen.getByText('Arrival'), { pointerType: 'touch' });
    fireEvent.contextMenu(screen.getByText('Arrival'));
    expect(onPointerDown).toHaveBeenCalledOnce();
    expect(onContextMenu).toHaveBeenCalledOnce();
  });
});
