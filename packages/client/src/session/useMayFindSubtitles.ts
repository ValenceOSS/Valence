import { useWhatIMayDo } from '@ValenceClient/session/useWhatIMayDo';

/**
 * Whether this account may search for subtitles while watching, by the same rule the server answers
 * with: anybody trusted with finding subtitles or with correcting titles, which an administrator is
 * unless both were taken away.
 *
 * @returns Whether to offer it, which is no until the server has said.
 */
const useMayFindSubtitles = (): boolean => {
  const { may } = useWhatIMayDo();

  return may('media.subtitles') || may('media.override');
};

export { useMayFindSubtitles };
