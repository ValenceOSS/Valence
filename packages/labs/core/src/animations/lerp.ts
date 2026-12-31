/** The number a share of the way from one number to another. */
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

export { lerp };
