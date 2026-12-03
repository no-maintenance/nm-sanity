import {useLocation} from '@remix-run/react';

import {useRootLoaderData} from '~/root';

export function useLocalePath(props: {path: string}) {
  const {locale} = useRootLoaderData();
  const {path} = props;
  const pathPrefix = locale.pathPrefix;

  if (pathPrefix) {
    return `${pathPrefix}${path}`;
  }

  return path;
}

/**
 * True when the current URL is the homepage of the active market — `/` for the
 * default locale, `/ca` or `/ca/` for a prefixed one. Anything keyed off
 * "is this the homepage" (fluid header, hero spacing) must use this rather
 * than `pathname === '/'`, which silently excludes every non-US market.
 */
export function useIsLocaleHome(): boolean {
  const {locale} = useRootLoaderData();
  const {pathname} = useLocation();
  const strip = (s: string) => s.replace(/\/+$/, '') || '/';
  return strip(pathname) === strip(locale?.pathPrefix || '/');
}
