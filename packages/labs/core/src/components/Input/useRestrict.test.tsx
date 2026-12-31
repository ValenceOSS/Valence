import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { useRestrict } from "@ValenceLabs/core/components/Input/useRestrict";

const Field = ({
  allow,
  min,
  max,
  type = "text",
}: {
  allow?: RegExp;
  min?: number;
  max?: number;
  type?: string;
}) => {
  const [el, setEl] = useState<HTMLInputElement | null>(null);
  useRestrict(el, { allow, min, max });
  return <input ref={setEl} type={type} aria-label="Amount" defaultValue="" />;
};
Field.displayName = "Field";

const typeIn = (el: HTMLElement, value: string) => fireEvent.input(el, { target: { value } });

describe("useRestrict", () => {
  it("turns away characters outside what is allowed", () => {
    render(<Field allow={/^\d*$/u} />);
    const field = screen.getByLabelText<HTMLInputElement>("Amount");
    typeIn(field, "12");
    typeIn(field, "12a");
    expect(field.value).toBe("12");
  });

  it("never lets a number pass its ceiling", () => {
    render(<Field max={10} />);
    const field = screen.getByLabelText<HTMLInputElement>("Amount");
    typeIn(field, "9");
    typeIn(field, "99");
    expect(field.value).toBe("9");
  });

  it("raises a number below its floor on leaving", () => {
    render(<Field min={5} />);
    const field = screen.getByLabelText<HTMLInputElement>("Amount");
    typeIn(field, "2");
    fireEvent.blur(field);
    expect(field.value).toBe("5");
  });

  it("keeps a minus sign out when the floor is not below nothing", () => {
    render(<Field min={0} />);
    const field = screen.getByLabelText<HTMLInputElement>("Amount");
    typeIn(field, "-");
    expect(field.value).toBe("");
  });

  it("refuses exponent and sign keys in a number field", () => {
    render(<Field type="number" min={0} />);
    const field = screen.getByLabelText("Amount");
    expect(fireEvent.keyDown(field, { key: "e" })).toBe(false);
    expect(fireEvent.keyDown(field, { key: "-" })).toBe(false);
    expect(fireEvent.keyDown(field, { key: "5" })).toBe(true);
  });
});
