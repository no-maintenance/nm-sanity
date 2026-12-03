import {useRootLoaderData} from '~/root';
import {useIsLocaleHome} from '~/hooks/use-locale-path';
import {stegaClean} from '@sanity/client/stega';

/**
 * Returns whether the fluid header should be enabled for the current page.
 * This matches the logic in the header component.
 */
export function useShouldHaveFluidHeader(): boolean {
  const {sanityRoot} = useRootLoaderData();
  const data = sanityRoot?.data;
  const header = data?.header;

  const enableFluidHeader = stegaClean(header?.enableFluidHeader) || false;
  const fluidHeaderOnHomePage = stegaClean(header?.fluidHeaderOnHomePage) || false;
  const isHomePage = useIsLocaleHome();

  return Boolean(enableFluidHeader && (isHomePage && fluidHeaderOnHomePage));
} 