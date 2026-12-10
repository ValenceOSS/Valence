import { isApplePreview } from './isApplePreview';

/**
 * Where this server plays an Apple Music preview from, so a page never reaches Apple itself.
 *
 * @param apple - The preview's address at Apple, where there is one.
 * @returns The server's address for it, or nothing where there is no preview.
 */
const previewAddressOf = (apple: string | null | undefined): string | null =>
  apple === null || apple === undefined || !isApplePreview(apple)
    ? null
    : `/api/music/catalogue/previews?from=${encodeURIComponent(apple)}`;

export { previewAddressOf };
