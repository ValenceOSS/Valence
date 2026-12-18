import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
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
});
