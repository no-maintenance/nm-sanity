import {useNavigate} from '@remix-run/react';
import {useEffect, useState} from 'react';

import {useLocalePath} from '~/hooks/use-locale-path';
import {resolveSwatch, swatchFromHex} from '~/lib/color-swatch';
import {splitTitleNameColor} from '~/lib/product-title';
import {cn} from '~/lib/utils';

export type CardSwatchImage = {
  altText?: null | string;
  height?: null | number;
  url: string;
  width?: null | number;
};

/** A sibling colour product, as fetched on the ProductCard fragment. */
export type CardSibling = {
  availableForSale?: boolean;
  featuredImage?: CardSwatchImage | null;
  handle?: string;
  id?: string;
  swatchColor?: {value?: null | string} | null;
  title?: string;
  variants?: {
    nodes: {
      availableForSale: boolean;
      compareAtPrice?: {amount: string; currencyCode: string} | null;
      id?: string;
      price?: {amount: string; currencyCode: string} | null;
      title: string;
    }[];
  } | null;
};

/**
 * Collection card: colour circles in the bottom-left of the image.
 *
 * Design rules (product card - color-01 mock, mobile + desktop):
 *  - hovering a circle previews that colour on the card — its first photo,
 *    its name/colour line and its size availability (reported up via
 *    `onHover` with the whole sibling) — and moves the ring to the hovered circle
 *  - desktop: clicking a circle opens that colour's product page
 *  - touch (no hover): tapping a circle SELECTS that colour on the card instead
 *    — photo, name/colour line, sizes and the ring switch, and only tapping the
 *    photo opens the (selected) product page (Daniel, 2026-12-01)
 *  - each circle is ONE flat colour (`custom.swatch_color`, else a colour-name
 *    match); the product photo is never used as the circle fill
 *
 * The row sits OUTSIDE the card's <Link> (over the image via a relative
 * wrapper) so a tap that lands before the JS is active does nothing instead of
 * falling through to the card's link. Renders nothing when there's no colour
 * family.
 */
export function ProductCardSwatches(props: {
  currentHandle?: string;
  currentSwatchColor?: null | string;
  currentTitle?: null | string;
  onHover: (sibling: CardSibling | null) => void;
  /** Touch devices: a tapped colour becomes the card's selected colour. */
  onSelect?: (sibling: CardSibling | null) => void;
  /** Handle of the colour currently shown on the card (selected or own). */
  selectedHandle?: string;
  siblings?: CardSibling[] | null;
}) {
  const {currentHandle, currentSwatchColor, currentTitle, onHover, onSelect, selectedHandle, siblings} = props;
  const navigate = useNavigate();
  const productsPath = useLocalePath({path: '/products'});

  // No hover available (phones/tablets) → tap selects instead of navigating.
  const [tapSelects, setTapSelects] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(hover: none)');
    const update = () => setTapSelects(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  const refs = (siblings ?? []).filter((s) => s?.handle);
  if (!currentHandle || refs.length === 0) return null;

  // The card's own colour leads (Daniel, 2026-12-01: "whichever product is
  // showing, that colour should be first"), then the rest of the family in
  // its fixed list order, deduped by handle.
  const seen = new Set<string>();
  const family = [{handle: currentHandle}, ...refs].filter((p) => {
    if (!p.handle || seen.has(p.handle)) return false;
    seen.add(p.handle);
    return true;
  }) as CardSibling[];

  if (family.length < 2) return null;

  // Phones: never a second row — show at most MOBILE_MAX circles (the card's
  // own colour is always first, so it is always among them) and hide the rest.
  // Desktop shows the whole family. (Daniel, 2026-12-02)
  const MOBILE_MAX = 5;

  return (
    <div
      aria-label="Colours"
      className="group/csw absolute bottom-0 left-0 z-5 m-2 flex flex-wrap items-center gap-x-4 gap-y-2 max-md:flex-nowrap"
      onMouseLeave={() => onHover(null)}
      role="list"
    >
      {family.map((p, index) => {
        const isCurrent = p.handle === currentHandle;
        const hiddenOnMobile = index >= MOBILE_MAX;
        // the ring marks the colour the card is showing (a tapped selection, or its own)
        const isShown = p.handle === (selectedHandle ?? currentHandle);
        const sibling = refs.find((r) => r.handle === p.handle) ?? null;
        const title = sibling?.title ?? (isCurrent ? currentTitle : undefined);
        const colorName = splitTitleNameColor(title).color || title || '';
        const hex =
          sibling?.swatchColor?.value ?? (isCurrent ? currentSwatchColor : null);
        const swatch = swatchFromHex(hex) ?? resolveSwatch(colorName);
        const soldOut = sibling?.availableForSale === false;
        const href = `${productsPath}/${p.handle}`;

        const go = (e: {preventDefault: () => void; stopPropagation: () => void}) => {
          e.preventDefault();
          e.stopPropagation();
          // decide at tap time too, in case the tap lands before the effect ran
          const touch =
            tapSelects || window.matchMedia('(hover: none)').matches;
          if (touch && onSelect) {
            // phone: switch the card in place (own colour → back to the card's product)
            onSelect(isCurrent ? null : sibling);
            return;
          }
          // carry the card's colour so the product page keeps this card's order
          if (!isCurrent) navigate(href, {state: {swatchAnchor: currentHandle}});
        };

        return (
          <span
            aria-current={isShown ? 'true' : undefined}
            aria-label={colorName || p.handle}
            className={cn(
              'relative block size-4 shrink-0 cursor-pointer rounded-full ring-foreground ring-offset-2 ring-offset-background transition-shadow',
              'focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring',
              swatch?.isLight && 'border border-border',
              hiddenOnMobile && 'max-md:hidden',
              // transparent + no offset (not ring-0) so no hairline/white halo remains
              isShown &&
                'ring-1 group-hover/csw:not-hover:ring-transparent group-hover/csw:not-hover:ring-offset-0',
              'hover:ring-1',
            )}
            key={p.handle}
            onClick={go}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') go(e);
            }}
            onMouseEnter={() => onHover(isCurrent ? null : sibling)}
            role="link"
            tabIndex={0}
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
        );
      })}
    </div>
  );
}
