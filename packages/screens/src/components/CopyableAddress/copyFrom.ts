/**
 * Copies what a field shows. A browser only offers its clipboard to a page served over HTTPS or from
 * localhost, so anywhere else the field's text is selected and copied from there, and is left
 * selected for somebody to copy themselves where even that is refused.
 *
 * @param field - The field.
 * @returns Whether it was copied.
 */
const copyFrom = async (field: HTMLInputElement): Promise<boolean> => {
  if ('clipboard' in navigator) {
    await navigator.clipboard.writeText(field.value);

    return true;
  }

  field.select();

  return document.execCommand('copy');
};

export { copyFrom };
