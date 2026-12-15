type SkeletonKind = 'films' | 'shows' | 'books' | 'audiobooks' | 'artists' | 'albums' | 'people';

type SearchSkeletonsProps = {
  kinds: readonly SkeletonKind[];
  titles?: Partial<Record<SkeletonKind, string>>;
};

export type { SearchSkeletonsProps, SkeletonKind };
