import { useWhatIMayDo } from '@ValenceClient/session/useWhatIMayDo';

/**
 * Whether this account may search for subtitles while watching, by the same rule the server answers
 * with: an administrator, or anybody trusted with finding subtitles or with correcting titles.
 *
 * @returns Whether to offer it, which is no until the server has said.
 */
const useMayFindSubtitles = (): boolean => {
  const { may, mayAdminister } = useWhatIMayDo();

  return mayAdminister || may('media.subtitles') || may('media.override');
};

export { useMayFindSubtitles };
