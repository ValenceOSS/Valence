import { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { OriginList } from "@ValenceScreens/components/OriginList/OriginList";
import type { OriginListProps } from "@ValenceScreens/components/OriginList/OriginList.types";

const HERE = "http://192.168.1.40:8420";

const PUBLIC = "https://valence.example.com";

const NOT_AN_ADDRESS = "Each origin must be a full URL, such as http://192.168.1.40:8420.";

type HeldProps = Omit<OriginListProps, "origins" | "onOriginsChange"> & {
  origins?: string[];
  onOriginsChange?: (origins: string[]) => void;
};

const Held = ({ origins: start = [HERE], onOriginsChange, ...rest }: HeldProps) => {
  const [origins, setOrigins] = useState(start);

  return (
    <OriginList
      origins={origins}
      onOriginsChange={(next) => {
        setOrigins(next);
        onOriginsChange?.(next);
      }}
      {...rest}
    />
  );
};

describe("OriginList", () => {
  it("lists the addresses, marking the one this browser came in on", () => {
    render(<Held browserOrigin={HERE} />);

    const list = screen.getByRole("list");

    expect(list).toHaveTextContent(HERE);
    expect(list).toHaveTextContent("This browser");
  });

  it("offers the suggested addresses not already listed, and adds one when chosen", async () => {
    render(<Held suggestedOrigins={[HERE, "http://192.168.1.40:5173"]} />);

    expect(screen.queryByRole("button", { name: HERE })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "http://192.168.1.40:5173" }));

    expect(screen.getByRole("list")).toHaveTextContent("http://192.168.1.40:5173");
    expect(screen.queryByText("Suggested:")).not.toBeInTheDocument();
  });

  it("removes an address, and says when none are left", async () => {
    render(<Held />);

    await userEvent.click(screen.getByRole("button", { name: `Remove ${HERE}` }));

    expect(screen.getByText("Enter at least one origin.")).toBeInTheDocument();
  });

  it("adds a typed address as the origin a browser sends", async () => {
    render(<Held />);

    await userEvent.type(screen.getByLabelText("Add another address"), `${PUBLIC}/home`, {
      delay: null,
    });
    await userEvent.click(screen.getByRole("button", { name: "Add" }));

    expect(screen.getByRole("list")).toHaveTextContent(PUBLIC);
    expect(screen.getByLabelText("Add another address")).toHaveValue("");
  });

  it("does not list an address twice", async () => {
    render(<Held />);

    await userEvent.type(screen.getByLabelText("Add another address"), `${HERE}/{Enter}`, {
      delay: null,
    });

    expect(screen.getAllByRole("button", { name: `Remove ${HERE}` })).toHaveLength(1);
  });

  it("says what is wrong with something that is not an address, until it is changed", async () => {
    render(<Held />);

    const field = screen.getByLabelText("Add another address");

    await userEvent.type(field, "valence.local{Enter}", { delay: null });

    expect(screen.getByText(NOT_AN_ADDRESS)).toBeInTheDocument();

    await userEvent.type(field, "x", { delay: null });

    expect(screen.queryByText(NOT_AN_ADDRESS)).not.toBeInTheDocument();
  });

  it("cannot add nothing", () => {
    render(<Held />);

    expect(screen.getByRole("button", { name: "Add" })).toBeDisabled();
  });

  it("lists what the environment names first, and offers no way to remove it", () => {
    render(<Held configuredOrigins={[PUBLIC]} />);

    const rows = screen.getAllByRole("listitem");

    expect(rows[0]).toHaveTextContent(PUBLIC);
    expect(rows[0]).toHaveTextContent(
      "Set in the server’s environment, so it can’t be removed here",
    );
    expect(screen.queryByRole("button", { name: `Remove ${PUBLIC}` })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: `Remove ${HERE}` })).toBeInTheDocument();
  });

  it("lists an address once where the environment names it too", () => {
    render(<Held origins={[PUBLIC, HERE]} configuredOrigins={[PUBLIC]} />);

    expect(screen.getAllByText(PUBLIC)).toHaveLength(1);
  });

  it("does not add an address the environment already names", async () => {
    const onOriginsChange = vi.fn();

    render(<Held configuredOrigins={[PUBLIC]} onOriginsChange={onOriginsChange} />);

    await userEvent.type(screen.getByLabelText("Add another address"), `${PUBLIC}{Enter}`, {
      delay: null,
    });

    expect(onOriginsChange).not.toHaveBeenCalled();
  });
});
