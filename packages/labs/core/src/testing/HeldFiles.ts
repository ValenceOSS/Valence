class HeldFiles {
  held: File[] = [];

  items = {
    add: (file: File): void => {
      this.held.push(file);
    },
  };

  get files(): File[] {
    return this.held;
  }
}

export { HeldFiles };
