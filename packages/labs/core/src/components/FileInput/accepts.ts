/** Whether a file matches an accept list such as "image/*,.srt". */
const accepts = (file: File, accept: string | undefined) => {
  if (accept === undefined || accept.trim() === '') return true;
  return accept
    .split(',')
    .map((a) => a.trim().toLowerCase())
    .some((a) =>
      a.startsWith('.')
        ? file.name.toLowerCase().endsWith(a)
        : a.endsWith('/*')
          ? file.type.startsWith(a.slice(0, -1))
          : file.type === a,
    );
};

export { accepts };
