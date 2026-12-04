/**
 * What a server is called without the port it announced on the end, for showing it above its
 * address, which says the port already. A server announces its port only so two on one machine do
 * not share a name; a port that is not the address's own is kept, since it then says something.
 *
 * @param name - What the server is called.
 * @param address - Where it answers.
 * @returns The name, less its port where the address says it.
 */
const nameWithoutItsPort = (name: string, address: string): string => {
  const port = /:(\d+)\/?$/u.exec(address)?.[1];

  return port !== undefined && name.endsWith(` (${port})`)
    ? name.slice(0, -` (${port})`.length)
    : name;
};

export { nameWithoutItsPort };
