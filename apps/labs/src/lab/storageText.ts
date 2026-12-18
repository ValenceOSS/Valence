/** A size in gigabytes, said in terabytes from a thousand up. */
const storageText = (gb: number) =>
  gb >= 1000 ? `${(gb / 1000).toFixed(1)} TB` : `${Math.round(gb)} GB`;

export { storageText };
