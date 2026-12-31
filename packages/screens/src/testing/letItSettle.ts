import { act } from "@testing-library/react";

/**
 * Lets what a render set off, such as its first reads from the server, finish before the test
 * looks at the page.
 */
const letItSettle = async (): Promise<void> => {
  await act(async () => {});
};

export { letItSettle };
