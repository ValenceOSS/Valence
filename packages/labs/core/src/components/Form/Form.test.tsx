import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { Form } from "@ValenceLabs/core/components/Form/Form";
import type { StandardSchema } from "@ValenceLabs/core/components/Form/StandardSchema";

const named: StandardSchema<
  Parameters<NonNullable<Parameters<typeof Form>[0]["onFormSubmit"]>>[0]
> = {
  "~standard": {
    validate: (values) =>
      values["name"] === "Films"
        ? { issues: [{ message: "That name is taken", path: ["name"] }] }
        : {},
  },
};

describe("Form", () => {
  it("hands over its answers when they are right", async () => {
    const onFormSubmit = vi.fn();
    render(
      <Form onFormSubmit={onFormSubmit}>
        <Field name="name" label="Library name">
          <Input />
        </Field>
        <button type="submit">Save</button>
      </Form>,
    );
    await userEvent.type(screen.getByLabelText("Library name"), "Shows");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onFormSubmit).toHaveBeenCalledWith({ name: "Shows" }, expect.anything());
  });

  it("holds back answers its schema turns down and says why", async () => {
    const onFormSubmit = vi.fn();
    render(
      <Form onFormSubmit={onFormSubmit} schema={named}>
        <Field name="name" label="Library name">
          <Input />
        </Field>
        <button type="submit">Save</button>
      </Form>,
    );
    await userEvent.type(screen.getByLabelText("Library name"), "Films");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("That name is taken")).toBeInTheDocument();
    expect(onFormSubmit).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.getByLabelText("Library name")).toHaveFocus());
  });
});
