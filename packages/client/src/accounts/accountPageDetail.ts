import { canKeepFiles } from '@ValenceClient/downloads/canKeepFiles';
import { say } from '@ValenceI18n/say';

/**
 * The line under a page's name at the head of an account page, saying what the page holds, on
 * every client: the phone and the web name some pages differently, so both names are known.
 *
 * @param page - The page's id.
 * @returns The line, or nothing where the page's name says enough.
 */
const accountPageDetail = (page: string): string | null => {
  switch (page) {
    case 'profile':
      return say('common.profileDetail');
    case 'appearance':
      return say('common.appearanceDetail');
    case 'watching':
    case 'playback':
      return say('common.whileWatchingDetail');
    case 'home':
      return say('common.chooseWhatShowsOnYourHomePage');
    case 'downloads':
      return canKeepFiles()
        ? say('screens.downloadsDialog.onceOneIsOnThisDevice')
        : say('screens.downloadsDialog.whatYouHaveAskedForOn');
    case 'requests':
      return say('common.requestsDetail');
    case 'inbox':
      return say('common.inboxDetail');
    case 'history':
      return say('common.historyDetail');
    case 'hidden':
      return say('common.hiddenDetail');
    case 'links':
    case 'shares':
      return say('common.sharesDetail');
    case 'profiles':
      return say('common.profilesDetail');
    case 'security':
      return say('common.securityDetail');
    case 'devices':
      return say('common.devicesDetail');
    default:
      return null;
  }
};

export { accountPageDetail };
