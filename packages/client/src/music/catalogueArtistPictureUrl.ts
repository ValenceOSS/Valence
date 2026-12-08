/**
 * Where the picture of an artist known only by name is read from: the one the catalogues have of
 * them, Apple Music's first.
 *
 * @param name - The artist's name.
 * @returns The picture's address.
 */
const catalogueArtistPictureUrl = (name: string): string =>
  `/api/music/catalogue/artists/picture?${new URLSearchParams({ name }).toString()}`;

export { catalogueArtistPictureUrl };
