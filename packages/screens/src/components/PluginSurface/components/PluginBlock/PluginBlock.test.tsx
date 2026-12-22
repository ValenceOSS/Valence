import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { PluginBlock } from './PluginBlock';

const common = {
  pluginId: 'p',
  fields: {},
  onField: vi.fn(),
  onAct: vi.fn(),
  onFlip: vi.fn(),
  isActing: false,
};

describe('PluginBlock', () => {
  it('draws a text block in the tone asked for', () => {
    renderInAnAddress(
      <PluginBlock {...common} block={{ type: 'text', text: 'Failed', tone: 'danger' }} />,
    );

    expect(screen.getByText('Failed')).toHaveClass('text-error');
  });

  it('tells its caller when a select changes', async () => {
    const onField = vi.fn();

    renderInAnAddress(
      <PluginBlock
        {...common}
        onField={onField}
        fields={{ list: 'a' }}
        block={{
          type: 'select',
          field: 'list',
          label: 'List',
          options: [
            { value: 'a', label: 'Alpha' },
            { value: 'b', label: 'Beta' },
          ],
        }}
      />,
    );

    await userEvent.click(screen.getByRole('combobox', { name: 'List' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Beta' }));

    expect(onField).toHaveBeenCalledWith('list', 'b');
  });

  it('shows a picture from outside only through this server', () => {
    renderInAnAddress(
      <PluginBlock
        {...common}
        block={{
          type: 'image',
          image: { kind: 'remote', url: 'https://img.example/a.png' },
          alt: 'Cover',
        }}
      />,
    );

    expect(screen.getByRole('img', { name: 'Cover' }).getAttribute('src')).toMatch(
      /^\/api\/plugins\/p\/image\?url=/u,
    );
  });

  it('holds off a switch that acts as it flips while the plugin answers a press, and only that kind', () => {
    renderInAnAddress(
      <div>
        <PluginBlock
          {...common}
          isActing
          block={{
            type: 'toggle',
            field: 'a',
            label: 'Saves',
            value: true,
            action: { id: 'save' },
          }}
        />
        <PluginBlock
          {...common}
          isActing
          block={{ type: 'toggle', field: 'b', label: 'Waits', value: true }}
        />
      </div>,
    );

    expect(screen.getByRole('switch', { name: 'Saves' })).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByRole('switch', { name: 'Waits' })).not.toHaveAttribute(
      'aria-disabled',
      'true',
    );
  });
});
