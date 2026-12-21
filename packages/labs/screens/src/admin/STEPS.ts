import type { StringKey } from '@ValenceI18n/StringKey';
import type { SetupStep } from '@ValenceLabs/screens/admin/SetupStep.types';

const STEPS = [
  {
    id: 'library',
    title: 'common.addALibrary',
    detail: 'screens.adminArea.adminSetupGuide.aLibraryIsAFolderOf',
  },
  {
    id: 'key',
    title: 'screens.adminArea.adminSetupGuide.addAMetadataKey',
    detail: 'screens.adminArea.adminSetupGuide.titlesArtworkYearsAndRatingsCome',
  },
  {
    id: 'scan',
    title: 'screens.adminArea.adminSetupGuide.scanYourLibraries',
    detail: 'screens.adminArea.adminSetupGuide.scanningReadsWhatIsInEach',
  },
] as const satisfies readonly { id: SetupStep; title: StringKey; detail: StringKey }[];

export { STEPS };
