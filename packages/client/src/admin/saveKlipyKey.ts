/**
 * Saves the KLIPY key that lets people search for a GIF to use as their profile picture. Without
 * one, GIFs are off and a picture can only be uploaded.
 *
 * @param klipyKey - The key.
 * @returns Whether it was written.
 */
const saveKlipyKey = async (klipyKey: string): Promise<boolean> => {
  const response = await fetch('/api/admin/settings', {
    method: 'PATCH',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ klipyKey }),
  }).catch(() => null);

  return response !== null && response.ok;
};

export { saveKlipyKey };
