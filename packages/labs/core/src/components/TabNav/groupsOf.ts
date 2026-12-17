/** Gathers choices into runs that share a group, keeping their order, so each run can sit under its group's name. */
const groupsOf = <T extends { group?: string | undefined }>(
  options: readonly T[],
): [string | undefined, T[]][] =>
  options.reduce<[string | undefined, T[]][]>((runs, option) => {
    const last = runs[runs.length - 1];
    if (last !== undefined && last[0] === option.group) last[1].push(option);
    else runs.push([option.group, [option]]);
    return runs;
  }, []);

export { groupsOf };
