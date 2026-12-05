/**
 * Where a server keeps the picture behind its sign-in screen, which anybody may ask for and which
 * answers with nothing where the server has none.
 *
 * @param address - Where the server is.
 * @returns Where its picture is.
 */
const backdropAddressOf = (address: string): string =>
  `${address.replace(/\/+$/u, '')}/api/splashscreen`;

export { backdropAddressOf };
