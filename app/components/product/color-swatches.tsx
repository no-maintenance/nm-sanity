import {Link, useLoaderData, useLocation} from '@remix-run/react';

import {useLocalePath} from '~/hooks/use-locale-path';
import {resolveSwatch, swatchFromHex} from '~/lib/color-swatch';
import {splitTitleNameColor} from '~/lib/product-title';
import {SIZE_VARIANT_OPTION_NAME} from '~/lib/shopify-collection';
import {abbreviateSize} from '~/lib/size-label';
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
 *  - the circles line up with the size labels beneath them: circle i sits in
 *    an invisible slot exactly as wide as size label i (same font classes as
 *    the size pills) and the row uses the size row's gap (gap-x-8 /
 *    sm:gap-x-6), so the centres match on every screen without measuring
 *  - each circle is ONE flat colour: the product's `custom.swatch_color`
 *    (measured most-prevalent garment colour, merchant-overridable), falling
 *    back to a colour-name match. The product photo is never used.
 */
export function ColorSwatches() {
  const data = useLoaderData<any>();
  const productsPath = useLocalePath({path: '/products'});
  // Hooks stay above the early return below (rules-of-hooks).
  const location = useLocation();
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

  // Order rule (Daniel, 2026-12-01): the colour the visitor ARRIVED with leads
  // (the colour shown on the card they clicked, or this product on a direct
  // visit), then the rest of the family in its fixed list order. That order is
  // then frozen while they click between colours — only the ring moves. The
  // entry colour travels in history state (no URL change); a fresh page load
  // has none and so leads with the product being shown.
  const stateAnchor = (location.state as {swatchAnchor?: string} | null)
    ?.swatchAnchor;
  const allHandles = new Set([product.handle, ...refs.map((r) => r.handle)]);
  const lead =
    stateAnchor && allHandles.has(stateAnchor) ? stateAnchor : product.handle;
  // Lead first, then the family's fixed list order with the current product
  // staying in its own slot — so the row matches the card it was entered from.
  const seen = new Set<string>();
  const inList = refs.some((r) => r.handle === product.handle);
  const family = [lead, ...refs.map((r) => r.handle), ...(inList ? [] : [product.handle])]
    .filter((h): h is string => {
      if (!h || seen.has(h)) return false;
      seen.add(h);
      return true;
    })
    .map((h) => (h === product.handle ? self : (byHandle.get(h) as LinkedProduct)));

  if (family.length < 2) return null;

  // Size labels exactly as the size row renders them (same option, same
  // abbreviation), so slot i below can mirror the width of size pill i.
  const sizeOption = (product.options ?? []).find(
    (o: {name?: string}) =>
      (o?.name ?? '').trim().toLowerCase() ===
      SIZE_VARIANT_OPTION_NAME.toLowerCase(),
  );
  const sizeLabels: string[] = (sizeOption?.values ?? []).map((v: string) =>
    abbreviateSize(v),
  );

  return (
    <div
      aria-label="Colour"
      className="group/sw mt-1 mb-2 sm:mb-1.5 flex flex-wrap items-center gap-x-8 gap-y-3 sm:gap-x-6"
      role="list"
    >
      {family.map((p, i) => {
        const isCurrent = p.handle === product.handle;
        const colorName = splitTitleNameColor(p.title).color || p.title || '';
        const swatch =
          swatchFromHex(p.swatchColor?.value) ?? resolveSwatch(colorName);
        const soldOut = p.availableForSale === false;
        const slotLabel = sizeLabels[i];

        return (
          <Link
            aria-current={isCurrent ? 'true' : undefined}
            aria-label={colorName}
            className={cn(
              // the slot: as wide as the matching size label (or the circle
              // itself when there's no label to mirror), as tall as the circle
              'group/slot relative flex h-4 shrink-0 items-center justify-center focus-visible:outline-hidden',
              !slotLabel && 'min-w-4',
            )}
            key={p.handle}
            prefetch="intent"
            role="listitem"
            // carry the entry colour so the row stays frozen across colour clicks
            state={{swatchAnchor: lead}}
            to={`${productsPath}/${p.handle}`}
          >
            {slotLabel && (
              <span
                aria-hidden
                className="invisible inline-block h-0 overflow-hidden text-xs leading-none whitespace-nowrap sm:text-sm"
              >
                {slotLabel}
              </span>
            )}
            <span
              aria-hidden
              className={cn(
                'absolute top-1/2 left-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full ring-foreground ring-offset-2 ring-offset-background transition-shadow',
                'group-focus-visible/slot:ring-2 group-focus-visible/slot:ring-ring',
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
                  <span className="block h-[1.5px] w-full rotate-45 bg-black" />
                </span>
              )}
            </span>
          </Link>
        );
      })}
    </div>
  );
}
