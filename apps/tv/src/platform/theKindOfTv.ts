import { t } from '@ValenceI18n/t';
import { whichTv } from '@ValenceTv/native/whichTv';
import { theTvsMaker } from '@ValenceTv/platform/theTvsMaker';
import type { TvKind } from '@ValenceTv/platform/TvKind';

const NAMES: Record<TvKind, () => string> = {
  appleTv: () => t('common.appleTV'),
  androidTv: () => t('common.androidTV'),
  fireTv: () => t('common.fireTV'),
  lgTv: () => t('common.lgTV'),
  samsungTv: () => t('common.samsungTV'),
  xbox: () => t('common.xbox'),
  smartTv: () => {
    const maker = theTvsMaker();

    return maker === null ? t('common.smartTV') : t('common.makerTV', { maker });
  },
};

/**
 * What kind of television this is, as a person would name the box: an Apple TV, a Fire TV, an
 * Android TV, or an LG, Samsung or other smart TV, or an Xbox, whose browser shows the TV layout.
 * Another maker's television is named after its maker where its browser says who that is.
 *
 * @param kind - Which kind it is, which is this television's own unless a test says otherwise.
 * @returns The kind of television.
 */
const theKindOfTv = (kind: TvKind = whichTv()): string => NAMES[kind]();

export { theKindOfTv };
