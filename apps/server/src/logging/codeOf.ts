/**
 * Reads the code Node and its libraries put on a failure, such as ECONNREFUSED or EACCES, which
 * names the fault where the message does not.
 *
 * @param error - The failure.
 * @returns Its code, or null where it has none.
 */
const codeOf = (error: Error): string | null =>
  'code' in error && typeof error.code === 'string' ? error.code : null;

export { codeOf };
