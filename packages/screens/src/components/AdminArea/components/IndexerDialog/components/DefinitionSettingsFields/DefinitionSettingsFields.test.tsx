import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { DefinitionSettingsFields } from './DefinitionSettingsFields';
import type { IndexerDefinitionSetting } from '@ValenceContracts/schemas/IndexerDefinition';

const SETTINGS: IndexerDefinitionSetting[] = [
  {
    name: 'username',
    kind: 'text',
    label: 'Username',
    detail: null,
    default: null,
    options: [],
    isSecret: false,
  },
  {
    name: 'password',
    kind: 'password',
    label: 'Password',
    detail: null,
    default: null,
    options: [],
    isSecret: true,
  },
  {
    name: 'apikey',
    kind: 'text',
    label: 'API key',
    detail: null,
    default: null,
    options: [],
    isSecret: true,
  },
  {
    name: 'freeleech',
    kind: 'checkbox',
    label: 'Freeleech only',
    detail: null,
    default: true,
    options: [],
    isSecret: false,
  },
  {
    name: 'sort',
    kind: 'select',
    label: 'Sort by',
    detail: null,
    default: 'time',
    options: [
      { value: 'time', label: 'Created' },
      { value: 'size', label: 'Size' },
    ],
    isSecret: false,
  },
  {
    name: 'note',
    kind: 'info',
    label: 'About',
    detail: 'Find your key in your profile.',
    default: null,
    options: [],
    isSecret: false,
  },
  {
    name: 'info_cookie',
    kind: 'info',
    label: 'info_cookie',
    detail: 'Copy the cookie.',
    default: null,
    options: [],
    isSecret: false,
  },
  {
    name: 'empty',
    kind: 'info',
    label: 'Empty',
    detail: '',
    default: null,
    options: [],
    isSecret: false,
  },
];

/**
 * Draws the fields.
 */
const draw = (values = {}, secretsSet: string[] = []) => {
  const onChange = vi.fn();

  renderInAnAddress(
    <DefinitionSettingsFields
      settings={SETTINGS}
      values={values}
      secretsSet={secretsSet}
      onChange={onChange}
    />,
  );

  return onChange;
};

describe('DefinitionSettingsFields', () => {
  it('draws each setting as a row of what it is', () => {
    draw({ username: 'ada' });

    expect(screen.getByRole('textbox', { name: /Username/ })).toHaveValue('ada');
    expect(screen.getByLabelText(/Password/, { selector: 'input' })).toHaveAttribute(
      'type',
      'password',
    );
    expect(screen.getByLabelText(/API key/, { selector: 'input' })).toHaveAttribute(
      'type',
      'password',
    );
    expect(screen.getByRole('switch', { name: 'Freeleech only' })).toBeChecked();
    expect(screen.getByRole('combobox', { name: 'Sort by' })).toHaveTextContent('Created');
  });

  it('keeps a titled note behind the information button of the setting before it', async () => {
    const user = userEvent.setup();

    draw();

    expect(screen.queryByText('Find your key in your profile.')).not.toBeInTheDocument();

    await user.hover(screen.getByRole('button', { name: 'About Sort by' }));

    expect(await screen.findByText('Find your key in your profile.')).toBeInTheDocument();
  });

  it('sets a note about the whole site beneath the settings, in plain sight', () => {
    draw();

    expect(screen.getByText('Copy the cookie.')).toBeInTheDocument();
  });

  it('says a kept secret is saved, rather than showing it', async () => {
    const user = userEvent.setup();

    draw({}, ['password']);

    expect(screen.getByLabelText('Password', { selector: 'input' })).toHaveAttribute(
      'placeholder',
      'Saved',
    );

    await user.hover(screen.getByRole('button', { name: 'About Password' }));

    expect(await screen.findByText(/Enter a new value to replace it/)).toBeInTheDocument();
  });

  it('says what changed', async () => {
    const user = userEvent.setup({ delay: null });
    const onChange = draw({ freeleech: false, sort: 'size' });

    await user.type(screen.getByRole('textbox', { name: /Username/ }), 'g');
    await user.click(screen.getByRole('switch', { name: 'Freeleech only' }));
    await user.click(screen.getByRole('combobox', { name: 'Sort by' }));
    await user.click(await screen.findByRole('option', { name: 'Created' }));

    expect(onChange).toHaveBeenCalledWith('username', 'g');
    expect(onChange).toHaveBeenCalledWith('freeleech', true);
    expect(onChange).toHaveBeenCalledWith('sort', 'time');
  });

  it('shows a choice it has no label for by its value, starting with a capital', () => {
    draw({ sort: 'relevance' });

    expect(screen.getByRole('combobox', { name: 'Sort by' })).toHaveTextContent('Relevance');
  });

  it('keeps a switch’s explanation behind its information button', async () => {
    const user = userEvent.setup();

    renderInAnAddress(
      <DefinitionSettingsFields
        settings={[
          {
            name: 'disablesort',
            kind: 'checkbox',
            label: 'Disable sorting - the site stops sorting under load',
            detail: null,
            default: false,
            options: [],
            isSecret: false,
          },
        ]}
        values={{}}
        secretsSet={[]}
        onChange={vi.fn()}
      />,
    );

    expect(screen.getByRole('switch', { name: 'Disable sorting' })).toBeInTheDocument();

    await user.hover(screen.getByRole('button', { name: 'About Disable sorting' }));

    expect(await screen.findByText('The site stops sorting under load')).toBeInTheDocument();
  });

  it('sets the rows it is given first, in the same list', () => {
    renderInAnAddress(
      <DefinitionSettingsFields settings={SETTINGS} values={{}} secretsSet={[]} onChange={vi.fn()}>
        <p>Leading row</p>
      </DefinitionSettingsFields>,
    );

    expect(screen.getByText('Leading row').parentElement).toBe(
      screen.getByRole('textbox', { name: /Username/ }).closest('.v-list'),
    );
  });

  it('sets a display name so devtools can identify it', () => {
    expect(DefinitionSettingsFields.displayName).toBe('DefinitionSettingsFields');
  });
});
