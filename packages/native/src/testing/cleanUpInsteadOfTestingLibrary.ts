/**
 * Stops Testing Library cleaning up after each test by itself, which waits a turn outside `act` first, so the app's own setup can settle each test inside `act` and then clean up.
 *
 * @param environment - The test process's environment, which Testing Library reads as it loads.
 */
const cleanUpInsteadOfTestingLibrary = (environment: Record<string, string | undefined>): void => {
  environment["RNTL_SKIP_AUTO_CLEANUP"] = "true";
  Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);
};

export { cleanUpInsteadOfTestingLibrary };
