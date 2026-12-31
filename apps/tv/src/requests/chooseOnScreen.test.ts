import { Alert } from "react-native";
import { putThePromptAway, whenPrompted } from "@ValenceTv/navigation/prompts";
import type { Prompt } from "@ValenceTv/navigation/prompts";
import { chooseOnScreen } from "@ValenceTv/requests/chooseOnScreen";

const CHOICE = {
  title: "Request this song",
  message: "Low Tide by Mara Quill isn’t in your library.",
  options: ["This song", "Whole album", "Cancel"],
  cancelButtonIndex: 2,
};

afterEach(() => {
  putThePromptAway();
  jest.restoreAllMocks();
});

describe("chooseOnScreen", () => {
  it("asks in tvOS’s own alert, a button for each choice, the cancelling one marked, and says which was pressed", () => {
    const alert = jest.spyOn(Alert, "alert").mockImplementation(jest.fn());
    const onPicked = jest.fn();

    chooseOnScreen(CHOICE, onPicked, "ios");

    const buttons = alert.mock.calls[0]?.[2] ?? [];

    expect(alert.mock.calls[0]?.[0]).toBe("Request this song");
    expect(buttons.map((button) => [button.text, button.style])).toEqual([
      ["This song", "default"],
      ["Whole album", "default"],
      ["Cancel", "cancel"],
    ]);

    buttons[1]?.onPress?.();

    expect(onPicked).toHaveBeenCalledWith(1);
  });

  it("asks on Android TV in a prompt over the screen holding every choice, and says which was pressed", () => {
    const alert = jest.spyOn(Alert, "alert").mockImplementation(jest.fn());
    const onPicked = jest.fn();
    const shown: { prompt: Prompt | null } = { prompt: null };
    const stop = whenPrompted((prompt) => {
      shown.prompt = prompt;
    });
    const options = ["One", "Two", "Three", "Four", "Five", "Six", "Cancel"];

    chooseOnScreen({ ...CHOICE, options, cancelButtonIndex: 6 }, onPicked, "android");
    stop();

    expect(alert).not.toHaveBeenCalled();
    expect(shown.prompt?.title).toBe("Request this song");
    expect(shown.prompt?.message).toBe("Low Tide by Mara Quill isn’t in your library.");
    expect(shown.prompt?.buttons.map((button) => [button.text, button.style])).toEqual([
      ["One", "default"],
      ["Two", "default"],
      ["Three", "default"],
      ["Four", "default"],
      ["Five", "default"],
      ["Six", "default"],
      ["Cancel", "cancel"],
    ]);

    shown.prompt?.buttons[4]?.onPress?.();

    expect(onPicked).toHaveBeenCalledWith(4);
  });
});
