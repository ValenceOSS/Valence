const QUOTED = /"([a-z][a-zA-Z0-9]*(?:\.[a-z0-9][a-zA-Z0-9]*)+)"/gu;

const TOKEN = /\{\{([a-z][a-zA-Z0-9]*(?:\.[a-z0-9][a-zA-Z0-9]*)+)\}\}/gu;

/**
 * Which of Valence's strings a file of the add-on names: a handler quoted in its Python, or written
 * as `{{handler}}` in one of its templates.
 *
 * @param source - The file's text.
 * @param known - Every handler Valence has.
 * @returns The handlers it names that Valence has.
 */
const handlersNamedIn = (source: string, known: ReadonlySet<string>): string[] =>
  [...source.matchAll(QUOTED), ...source.matchAll(TOKEN)]
    .map((match) => match[1] ?? '')
    .filter((handler) => known.has(handler));

export { handlersNamedIn };
