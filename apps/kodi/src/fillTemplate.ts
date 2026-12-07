const TOKEN = /\{\{([\w.]+)\}\}/gu;

/**
 * Fills each `{{name}}` in one of the add-on's templates.
 *
 * @param template - The template's text.
 * @param fillings - What each name becomes.
 * @returns The filled text.
 * @throws When the template names something there is no filling for, so a typo fails the build.
 */
const fillTemplate = (template: string, fillings: ReadonlyMap<string, string>): string =>
  template.replaceAll(TOKEN, (_whole, name: string) => {
    const filling = fillings.get(name);

    if (filling === undefined) {
      throw new Error(`Nothing fills {{${name}}} in a Kodi add-on template.`);
    }

    return filling;
  });

export { fillTemplate };
