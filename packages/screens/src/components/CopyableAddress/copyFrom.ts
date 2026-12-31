/**
 * Copies what a field shows. A browser only offers its clipboard to a page served over HTTPS or from
 * localhost, and may still refuse, so otherwise the field's text is selected and copied from there,
 * and is left selected for somebody to copy themselves where even that is refused.
 *
 * @param field - The field.
 * @returns Whether it was copied.
 */
const copyFrom = async (field: HTMLInputElement): Promise<boolean> => {
  if ("clipboard" in navigator) {
    try {
      await navigator.clipboard.writeText(field.value);

      return true;
    } catch {
      field.focus();
    }
  }

  field.select();

  return document.execCommand("copy");
};

export { copyFrom };
