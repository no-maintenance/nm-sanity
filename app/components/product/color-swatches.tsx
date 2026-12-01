import {Link, useLoaderData} from '@remix-run/react';

import {useLocalePath} from '~/hooks/use-locale-path';
import {resolveSwatch, swatchFromHex} from '~/lib/color-swatch';
import {splitTitleNameColor} from '~/lib/product-title';
import {cn} from '~/lib/utils';

type LinkedProduct = {
  availableForSale?: boolean;
  handle?: string;
  id?: string;
  swatchColor?: {value?: null | string} | null;
  title?: string;
};

/**
 * Product page: a row of colour circles linking between the separate colour
 * products in a family (`custom.color_group` metafield). Sits between the
 * colour name and the size row. Renders nothing when a product isn't part of a
 * colour group, so it can never break a product page.
 *
 * Design rules (product card - color-02/03 mocks):
 *  - the colour name is already shown by the title block, so no label here
 *  - the selected colour wears a thin dark ring with a white gap
 *  - desktop hover only MOVES the ring to the hovered circle; click navigates
 *  - horizontal spacing is the size row's gap (gap-x-8 / sm:gap-x-6) so the two
 *    rows line up exactly
 *  - each circle is ONE flat colour: the product's `custom.swatch_color`
 *    (measured most-prevalent garment colour, merchant-overridable), falling
 *    back to a colour-name match. The product photo is never used.
 */
export function ColorSwatches() {
  const data = useLoaderData<any>();
  const productsPath = useLocalePath({path: '/products'});
  const product = data?.product;

  const refs: LinkedProduct[] = (
    product?.colorGroup?.references?.nodes ?? []
  ).filter((n: LinkedProduct) => n?.handle);

  if (!product?.handle || refs.length === 0) return null;

  const byHandle = new Map(refs.map((r) => [r.handle, r]));

  const self: LinkedProduct = {
    availableForSale: true,
    handle: product.handle,
    id: product.id,
    swatchColor: product.swatchColor ?? byHandle.get(product.handle)?.swatchColor,
    title: product.title,
  };

  // Keep the family's own order (the colour-group list, identical for every
  // member) so the row never reshuffles when you click between colours; the
  // current product just takes its live data in place. If a product somehow
  // isn't in its own list, it goes last rather than first for the same reason.
  const seen = new Set<string>();
  const inList = refs.some((r) => r.handle === product.handle);
  const family = (inList ? refs : [...refs, self])
    .map((p) => (p.handle === product.handle ? {...p, ...self} : p))
    .filter((p) => {
      if (!p.handle || seen.has(p.handle)) return false;
      seen.add(p.handle);
      return true;
    });

  if (family.length < 2) return null;

  return (
    <div
      aria-label="Colour"
      className="group/sw mt-1 mb-1 flex flex-wrap items-center gap-x-8 gap-y-3 sm:gap-x-6"
      role="list"
    >
      {family.map((p) => {
        const isCurrent = p.handle === product.handle;
        const colorName = splitTitleNameColor(p.title).color || p.title || '';
        const swatch =
          swatchFromHex(p.swatchColor?.value) ?? resolveSwatch(colorName);
        const soldOut = p.availableForSale === false;

        return (
          <Link
            aria-current={isCurrent ? 'true' : undefined}
            aria-label={colorName}
            className={cn(
              'relative block size-4 shrink-0 rounded-full ring-foreground ring-offset-2 ring-offset-background transition-shadow',
              'focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring',
              // light colours need a hairline so the circle stays visible on white
              swatch?.isLight && 'border border-border',
              // selected wears the ring; while any sibling is hovered the ring
              // leaves the selected one and follows the cursor instead
              // (transparent + no offset, not ring-0: a zero-width ring still leaves an
              // anti-aliased hairline under the white offset ring)
              isCurrent &&
                'ring-1 group-hover/sw:not-hover:ring-transparent group-hover/sw:not-hover:ring-offset-0',
              'hover:ring-1',
            )}
            key={p.handle}
            prefetch="intent"
            role="listitem"
            to={`${productsPath}/${p.handle}`}
          >
            {/* colour fill — only this layer fades when sold out, so the slash
                on top stays solid black */}
            <span
              aria-hidden
              className={cn('absolute inset-0 rounded-full', soldOut && 'opacity-70')}
              style={{background: swatch?.background ?? 'rgb(var(--muted))'}}
            />
            {soldOut && (
              <span className="absolute inset-0 flex items-center justify-center">
                <span className="block h-0.5 w-full rotate-45 bg-black" />
              </span>
            )}
          </Link>
        );
      })}
    </div>
  );
}
