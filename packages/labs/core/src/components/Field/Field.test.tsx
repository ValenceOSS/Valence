import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import type { SchemaOutcome } from '@ValenceLabs/core/components/Form/StandardSchema';
import type { FieldValue } from './Field.types';
import { Form } from '@ValenceLabs/core/components/Form/Form';
import { Input } from '@ValenceLabs/core/components/Input/Input';
import { Field } from './Field';

describe('Field', () => {
  it('labels and describes what it holds', () => {
    render(
      <Field label="Server name" description="Shown to everyone who joins">
        <Input />
      </Field>,
    );
    expect(screen.getByRole('textbox', { name: 'Server name' })).toHaveAccessibleDescription(
      'Shown to everyone who joins',
    );
  });

  it('shows the error it is given', () => {
    render(
      <Field label="Server name" error="Give the server a name" invalid>
        <Input />
      </Field>,
    );
    expect(screen.getByText('Give the server a name')).toBeInTheDocument();
  });

  it('says a missing answer in its own words', async () => {
    render(
      <Form>
        <Field
          name="server"
          label="Server name"
          messages={{ valueMissing: 'Give the server a name' }}
        >
          <Input required />
        </Field>
        <button type="submit">Save</button>
      </Form>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Give the server a name')).toBeInTheDocument();
  });

  it('keeps its name when the label is hidden', () => {
    render(
      <Field label="Search" hideLabel>
        <Input />
      </Field>,
    );
    expect(screen.getByRole('textbox', { name: 'Search' })).toBeInTheDocument();
  });
  it('checks its answer against a schema, then its own check', async () => {
    const longEnough = {
      '~standard': {
        validate: (value: FieldValue): SchemaOutcome =>
          String(value).length >= 3 ? {} : { issues: [{ message: 'Too short' }] },
      },
    };
    render(
      <Form>
        <Field
          name="server"
          label="Server name"
          optional="Optional"
          aside={<span>0 / 30</span>}
          schema={longEnough}
          validate={(value) => (value === 'admin' ? 'That name is taken' : null)}
        >
          <Input />
        </Field>
        <button type="submit">Save</button>
      </Form>,
    );
    expect(screen.getByText('Optional')).toBeInTheDocument();
    await userEvent.type(screen.getByRole('textbox', { name: /Server name/u }), 'ab');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Too short')).toBeInTheDocument();
    await userEvent.type(screen.getByRole('textbox', { name: /Server name/u }), 'cd');
    await userEvent.clear(screen.getByRole('textbox', { name: /Server name/u }));
    await userEvent.type(screen.getByRole('textbox', { name: /Server name/u }), 'admin');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('That name is taken')).toBeInTheDocument();
  });

  it('waits on a schema that answers later', async () => {
    const later = {
      '~standard': {
        validate: (value: FieldValue): Promise<SchemaOutcome> =>
          Promise.resolve(value === '' ? { issues: [] } : { issues: [{ message: 'Not yet' }] }),
      },
    };
    render(
      <Form>
        <Field name="server" label="Server name" schema={later}>
          <Input />
        </Field>
        <button type="submit">Save</button>
      </Form>,
    );
    await userEvent.type(screen.getByRole('textbox', { name: 'Server name' }), 'x');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Not yet')).toBeInTheDocument();
  });
});
