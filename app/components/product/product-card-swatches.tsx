import {useNavigate} from '@remix-run/react';

import {useLocalePath} from '~/hooks/use-locale-path';
import {resolveSwatch} from '~/lib/color-swatch';
import {splitTitleNameColor} from '~/lib/product-title';
import {cn} from '~/lib/utils';

export type CardSwatchImage = {
  altText?: null | string;
  height?: null | number;
  url: string;
  width?: null | number;
};

type Sibling = {
  availableForSale?: boolean;
  featuredImage?: CardSwatchImage | null;
  handle?: string;
  id?: string;
  title?: string;
};

/**
 * Collection card: colour circles in the bottom-left of the image.
 *
 * Design rules (product card - color-01 mock, mobile + desktop):
 *  - hovering a circle shows that colour's FIRST photo on the card and moves
 *    the ring to the hovered circle (reported up via `onHover`)
 *  - clicking / tapping a circle opens that colour's product page
 *
 * The whole card is already one <Link>, and anchors can't nest, so each circle
 * is a keyboard-focusable element that stops the card's own navigation and
 * routes to the sibling itself. Renders nothing when there's no colour family.
 */
export function ProductCardSwatches(props: {
  currentHandle?: string;
  onHover: (image: CardSwatchImage | null) => void;
  siblings?: Sibling[] | null;
}) {
  const {currentHandle, onHover, siblings} = props;
  const navigate = useNavigate();
  const productsPath = useLocalePath({path: '/products'});

  const refs = (siblings ?? []).filter((s) => s?.handle);
  if (!currentHandle || refs.length === 0) return null;

  // Current colour first, then siblings, deduped by handle.
  const seen = new Set<string>();
  const family = [{handle: currentHandle}, ...refs].filter((p) => {
    if (!p.handle || seen.has(p.handle)) return false;
    seen.add(p.handle);
    return true;
  }) as Sibling[];

  if (family.length < 2) return null;

  return (
    <div
      aria-label="Colours"
      className="group/csw absolute bottom-0 left-0 z-5 m-2 flex flex-wrap items-center gap-x-4 gap-y-2"
      onMouseLeave={() => onHover(null)}
      role="list"
    >
      {family.map((p) => {
        const isCurrent = p.handle === currentHandle;
        const sibling = refs.find((r) => r.handle === p.handle);
        const colorName =
          splitTitleNameColor(sibling?.title).color || sibling?.title || '';
        const swatch = resolveSwatch(colorName);
        const soldOut = sibling?.availableForSale === false;
        const image = sibling?.featuredImage ?? null;
        const href = `${productsPath}/${p.handle}`;

        const go = (e: {preventDefault: () => void; stopPropagation: () => void}) => {
          e.preventDefault();
          e.stopPropagation();
          if (!isCurrent) navigate(href);
        };

        return (
          <span
            aria-current={isCurrent ? 'true' : undefined}
            aria-label={colorName || p.handle}
            className={cn(
              'relative block size-4 shrink-0 cursor-pointer rounded-full ring-foreground ring-offset-2 ring-offset-background transition-shadow',
              'focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring',
              swatch?.isLight && 'border border-border',
              isCurrent && 'ring-1 group-hover/csw:not-hover:ring-0',
              'hover:ring-1',
              soldOut && 'opacity-40',
            )}
            key={p.handle}
            onClick={go}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') go(e);
            }}
            onMouseEnter={() => onHover(isCurrent ? null : image)}
            role="link"
            style={
              swatch
                ? {background: swatch.background}
                : image?.url
                  ? {
                      backgroundImage: `url(${image.url})`,
                      backgroundPosition: 'center',
                      backgroundSize: 'cover',
                    }
                  : {background: 'rgb(var(--muted))'}
            }
            tabIndex={0}
            title={colorName || undefined}
          >
            {soldOut && (
              <span className="absolute inset-0 flex items-center justify-center">
                <span className="block h-px w-full rotate-45 bg-foreground/60" />
              </span>
            )}
          </span>
        );
      })}
    </div>
  );
}
