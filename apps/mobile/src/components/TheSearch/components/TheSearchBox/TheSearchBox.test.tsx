import { render, userEvent, waitFor } from "@testing-library/react-native";
import { TheSearchBox } from "@ValenceMobile/components/TheSearch/components/TheSearchBox/TheSearchBox";

describe("TheSearchBox", () => {
  it("says what to look for, trimmed, once the typing stops", async () => {
    const onSettle = jest.fn();
    const drawn = await render(<TheSearchBox placeholder="Films" onSettle={onSettle} />);

    await userEvent.type(drawn.getByLabelText("Search"), " dune ");

    await waitFor(() => {
      expect(onSettle).toHaveBeenLastCalledWith("dune");
    });
    expect(onSettle).not.toHaveBeenCalledWith("d");
  });

  it("takes up words picked from elsewhere and searches for them", async () => {
    const onSettle = jest.fn();
    const drawn = await render(<TheSearchBox placeholder="Films" onSettle={onSettle} />);

    await drawn.rerender(
      <TheSearchBox placeholder="Films" onSettle={onSettle} chosen={{ words: "heat" }} />,
    );

    await waitFor(() => {
      expect(onSettle).toHaveBeenLastCalledWith("heat");
    });
  });
});
