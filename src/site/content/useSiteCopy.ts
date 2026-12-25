import { useLanguage } from '../../i18n/useLanguage';
import { siteCopy } from './copy';

/** The public pages' text in the active language. */
export const useSiteCopy = () => siteCopy[useLanguage((s) => s.language)];
