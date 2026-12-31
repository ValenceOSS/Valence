import { act } from "@testing-library/react-native";

const A_LIST_BATCHES_EVERY = 50;

const ROUNDS = 2;

/**
 * Waits, inside `act`, for a list to draw the cells it put off, which it does a batch at a time
 * once its batching period has passed, giving a batch that sets off another the time to draw too.
 *
 * @returns Once the list has drawn what it held back.
 */
const letTheListSettle = async (): Promise<void> => {
  await act(async () => {
    for (let round = 0; round < ROUNDS; round += 1) {
      await new Promise<void>((resolve) => {
        setTimeout(resolve, A_LIST_BATCHES_EVERY);
      });
    }
  });
};

export { letTheListSettle };
