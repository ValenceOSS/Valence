declare module '*?worker&url' {
  const address: string;

  // oxlint-disable-next-line import/no-default-export -- Vite hands a bundled worker to whatever imports it as its address, as the default export, and this only says so
  export default address;
}
