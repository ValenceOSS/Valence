/** Turns words into the lower-case, hyphenated form used in the page's anchors. */
const slugOf = (words: string) =>
  words
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export { slugOf };
