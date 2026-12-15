import { HOME_SECTIONS } from '@ValenceContracts/constants/HOME_SECTIONS';

/**
 * Whether a name is one of the home page's sections that can be left off, such as music.
 *
 * @param name - The name.
 * @returns Whether it is one.
 */
const isAHomeSection = (name: string): name is (typeof HOME_SECTIONS)[number] =>
  HOME_SECTIONS.some((section) => section === name);

export { isAHomeSection };
