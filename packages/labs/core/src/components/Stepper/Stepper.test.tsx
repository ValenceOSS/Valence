import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Stepper } from "@ValenceLabs/core/components/Stepper/Stepper";

const steps = [
  { value: "kind", label: "Kind" },
  { value: "folders", label: "Folders" },
  { value: "name", label: "Name" },
];

describe("Stepper", () => {
  it("says how far along you are as a bar", () => {
    render(
      <Stepper
        label="Add a library"
        steps={steps}
        current="folders"
        shape="bar"
        stepText={(n, total) => `Step ${n} of ${total}`}
      />,
    );
    expect(screen.getByText("Step 2 of 3")).toBeInTheDocument();
  });
});
