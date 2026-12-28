import type { ProductCardFragment } from 'types/shopify/storefrontapi.generated';

import { Link } from '@remix-run/react';
import { stegaClean } from '@sanity/client/stega';
import { flattenConnection } from '@shopify/hydrogen';
import { useState } from 'react';

import { useLocalePath } from '~/hooks/use-locale-path';
import { useSanityThemeContent } from '~/hooks/use-sanity-theme-content';
import CleanString from '../sanity/clean-string';
import { splitTitleNameColor } from '~/lib/product-title';
import { abbreviateSize } from '~/lib/size-label';
import { cn } from '~/lib/utils';
import { useRootLoaderData } from '~/root';

import { ProductBadges } from '../blocks/price-block';
import { ProductCardSwatches, type CardSibling } from './product-card-swatches';
import { ShopifyImage } from '../shopify-image';
import { ShopifyMoney } from '../shopify-money';
import { Card, CardContent, CardMedia } from '../ui/card';
import { urlWithTrackingParams } from '~/lib/search';

export function ProductCard(props: {
  className?: string;
  columns?: {
    desktop?: null | number;
    mobile?: null | number;
  };
  product?: ProductCardFragment & {
    trackingParameters?: string;
    searchTerm?: string;
  };
  /** Collection pages only: show the Sanity "Shipping begins" pill. */
  showShippingLabel?: boolean;
  skeleton?: {
    cardsNumber?: number;
  };
}) {
  const { columns, product, showShippingLabel, skeleton } = props;
  const { sanityRoot } = useRootLoaderData();
  const { themeContent } = useSanityThemeContent();
  const { data } = stegaClean(sanityRoot);
  const style = data?.settings?.productCards?.style;
  const textAlignment = data?.settings?.productCards?.textAlignment || 'left';
  const aspectRatio = data?.settings?.productCards?.imageAspectRatio || 'video';
  const shippingLabelFor = (handle?: string) =>
    showShippingLabel && handle
      ? data?.shippingLabels?.find((l) => l.handle === handle)?.date
      : undefined;
  const variants = product?.variants?.nodes.length
    ? flattenConnection(product?.variants)
    : null;
  const firstVariant = variants?.[0];

  // "Name - Colour" titles render as two lines (name above colour, no dash).
  // Titles without a colour — or with a size/sample suffix — come back with an
  // empty colour and show the name alone. Same helper the product page uses.
  const {color: productColor, name: productName} = splitTitleNameColor(
    product?.title,
  );

  // Check if all variants are sold out
  const allVariantsSoldOut = variants?.every(variant => !variant.availableForSale) ?? false;

  // Extract images from media
  const mediaImages = product?.media?.nodes
    ?.map(node => node.image)
    ?.filter(Boolean) || [];

  // Use media images if available, fallback to variant image
  const primaryImage = mediaImages[0] || firstVariant?.image;
  const secondaryImage = mediaImages[1];

  const [isHovered, setIsHovered] = useState(false);
  const currentImage = isHovered && secondaryImage ? secondaryImage : primaryImage;

  // Hovering a colour circle previews that colour on the card: its first photo
  // on top of the image (overriding the usual second-photo hover swap), and its
  // name/colour line + size availability below.
  const [hoverSibling, setHoverSibling] = useState<CardSibling | null>(null);
  // Touch devices: a tapped colour circle selects that colour on the card
  // (photo, name/colour, sizes, ring) instead of navigating; tapping the photo
  // then opens the selected colour's product page.
  const [selectedSibling, setSelectedSibling] = useState<CardSibling | null>(null);
  const shownSibling = hoverSibling ?? selectedSibling;
  const colorSiblings = (product as any)?.colorGroup?.references?.nodes ?? null;
  const hoverColorImage = shownSibling?.featuredImage ?? null;
  const {color: shownColor, name: shownName} = splitTitleNameColor(
    shownSibling?.title ?? product?.title,
  );
  const shownVariants = shownSibling?.variants?.nodes ?? variants;
  const productsPath = useLocalePath({path: '/products'});
  // Badges (SHIPS pill, SALE) follow the shown colour too (Daniel, 2026-12-01).
  const shownHandle = shownSibling?.handle ?? product?.handle;
  const shippingBeginsDate = shippingLabelFor(shownHandle);
  const badgeVariants = (shownSibling?.variants?.nodes ??
    product?.variants.nodes) as any;
  // Price (and sold-out state) follow the shown colour as well, when it differs.
  const shownFirstVariant = (shownSibling?.variants?.nodes?.[0] as any) ?? firstVariant;
  const shownSoldOut = shownSibling
    ? (shownSibling.variants?.nodes ?? []).every((v) => !v.availableForSale)
    : allVariantsSoldOut;


 
  const sizes = [
    '(min-width: 1200px) and (max-width: 1599px)',
    columns?.desktop ? `${100 / columns.desktop + 10}vw` : '25vw',
    '(min-width: 1024px) and (max-width: 1199px)',
    columns?.desktop ? `${100 / columns.desktop + 10}vw` : '33vw',
    '(min-width: 768px) and (max-width: 1023px)',
    columns?.mobile ? `${100 / columns.mobile + 10}vw` : '50vw',
    '100vw'
  ].join(', ');

  const path = useLocalePath({ 
    path: product?.trackingParameters && product?.searchTerm 
      ? urlWithTrackingParams({
          baseUrl: `/products/${product.handle}`,
          trackingParams: product.trackingParameters,
          term: product.searchTerm,
        })
      : `/products/${product?.handle}` 
  });

  const cardClass = cn(
    style === 'card'
      ? 'overflow-hidden rounded-(--product-card-border-corner-radius)'
      : 'rounded-t-[calc(var(--product-card-border-corner-radius)*1.2)]',
    style === 'card'
      ? 'border-[rgb(var(--border)_/_var(--product-card-border-opacity))] [border-width:var(--product-card-border-thickness)]'
      : 'border-0',
    style === 'card'
      ? '[box-shadow:rgb(var(--shadow)_/_var(--product-card-shadow-opacity))_var(--product-card-shadow-horizontal-offset)_var(--product-card-shadow-vertical-offset)_var(--product-card-shadow-blur-radius)_0px]'
      : 'shadow-none',
    style === 'standard' && 'bg-transparent',
    textAlignment === 'center'
      ? 'text-center'
      : textAlignment === 'right'
        ? 'text-right'
        : 'text-left',
  );

  const priceClass = cn(
    'mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 md:gap-3 *:overflow-hidden *:text-ellipsis *:whitespace-nowrap',
    textAlignment === 'center'
      ? 'justify-center'
      : textAlignment === 'right'
        ? 'justify-end'
        : 'justify-start',
  );
  return (
    <>
      {!skeleton && product && firstVariant ? (
        <Card
          className={cn(cardClass, 'group/card')}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          {currentImage && (
            // The colour row lives OUTSIDE the link (sibling of it, over the
            // image) so a tap on a circle can never fall through to the card's
            // navigation — not even before the page's JS is active.
            <div className="relative">
            <Link
              className="block"
              prefetch="intent"
              // a selected (tapped) colour makes the photo open THAT product, and
              // the product page keeps this card's colour order
              state={selectedSibling ? {swatchAnchor: product.handle} : undefined}
              to={selectedSibling?.handle ? `${productsPath}/${selectedSibling.handle}` : path}
            >
              <CardMedia
                aspectRatio={aspectRatio}
                className={cn(
                  'relative overflow-hidden',
                  style === 'standard' &&
                  'rounded-(--product-card-border-corner-radius)',
                  style === 'standard' &&
                  '[border-width:var(--product-card-border-thickness)] border-[rgb(var(--border)_/_var(--product-card-border-opacity))]',
                  style === 'standard' &&
                  '[box-shadow:rgb(var(--shadow)_/_var(--product-card-shadow-opacity))_var(--product-card-shadow-horizontal-offset)_var(--product-card-shadow-vertical-offset)_var(--product-card-shadow-blur-radius)_0px]',
                )}
              >
                <ShopifyImage
                  aspectRatio={cn(
                    aspectRatio === 'square' && '1/1',
                    aspectRatio === 'portrait' && '4/5',
                    aspectRatio === 'video' && '16/9',
                    aspectRatio === 'auto' &&
                    `${currentImage.width}/${currentImage.height}`,
                  )}
                  crop="center"
                  data={currentImage}
                  showBorder={false}
                  showShadow={false}
                  sizes={sizes}
                />
                {secondaryImage && (
                  <ShopifyImage
                    aspectRatio={cn(
                      aspectRatio === 'square' && '1/1',
                      aspectRatio === 'portrait' && '4/5',
                      aspectRatio === 'video' && '16/9',
                      aspectRatio === 'auto' &&
                      `${secondaryImage.width}/${secondaryImage.height}`,
                    )}
                    crop="center"
                    data={secondaryImage}
                    showBorder={false}
                    showShadow={false}
                    sizes={sizes}
                    className="absolute inset-0 opacity-0 group-hover/card:opacity-100"
                  />
                )}
                {hoverColorImage?.url && (
                  <ShopifyImage
                    aspectRatio={cn(
                      aspectRatio === 'square' && '1/1',
                      aspectRatio === 'portrait' && '4/5',
                      aspectRatio === 'video' && '16/9',
                      aspectRatio === 'auto' &&
                      `${hoverColorImage.width}/${hoverColorImage.height}`,
                    )}
                    crop="center"
                    data={hoverColorImage}
                    showBorder={false}
                    showShadow={false}
                    sizes={sizes}
                    className="absolute inset-0 z-[2]"
                  />
                )}
                <ProductBadges
                  compact={columns?.mobile === 2}
                  layout="card"
                  shippingBeginsDate={shippingBeginsDate}
                  variants={badgeVariants}
                />
              </CardMedia>
            </Link>
            <ProductCardSwatches
              currentHandle={product?.handle}
              currentSwatchColor={(product as any)?.swatchColor?.value ?? null}
              currentTitle={product?.title}
              onHover={setHoverSibling}
              onSelect={setSelectedSibling}
              selectedHandle={selectedSibling?.handle ?? product?.handle}
              siblings={colorSiblings}
            />
            </div>
          )}
          <Link
            className="block"
            prefetch="intent"
            state={selectedSibling ? {swatchAnchor: product.handle} : undefined}
            to={selectedSibling?.handle ? `${productsPath}/${selectedSibling.handle}` : path}
          >
            <CardContent className="pl-0 pt-2 pb-0 space-y-1">
              {/* Name on the first line, colour (grey) on the second — no
                  " - " separator. The type steps down on narrow screens so
                  names still fit: several collections render 2 columns on
                  mobile, leaving each card only ~153px wide at 390px.
                  `truncate` keeps the name to one line, and the colour line
                  always renders (a non-breaking space when a product has no
                  colour) so prices stay aligned across a row. */}
              <div className="underline-offset-4 max-sm:tracking-tight text-[10px] uppercase sm:text-[11px] md:text-xs">
                <div className="truncate">{shownName}</div>
                <div className="truncate text-gray-500">{shownColor || '\u00A0'}</div>
              </div>
              <div className="gap-truncate-e h-10">

                <div className={'hidden group-hover/card:block'}>
                  <div className={'flex gap-x-3  flex-wrap '}>
                    <ProductCardVariants variants={shownVariants} />
                  </div>
                </div>

                <div className={cn(priceClass, 'group-hover/card:hidden flex gap-4')}>
                  {!shownSoldOut && shownFirstVariant?.price ? (
                    <>
                      <ShopifyMoney
                        className="text-sm md:text-base"
                        data={shownFirstVariant.price}
                      />
                      {shownFirstVariant.compareAtPrice && (
                        <ShopifyMoney
                          className="text-sm line-through md:text-base opacity-50"
                          data={shownFirstVariant.compareAtPrice}
                        />
                      )}
                    </>
                  ) : (
                    <span className="flex gap-4 opacity-50">
                      <CleanString value={themeContent?.product?.soldOut} />
                    </span>
                  )}
                </div>
              </div>
            </CardContent>
          </Link>
        </Card>
      ) : skeleton ? (
        <Card className={cn('animate-pulse', cardClass)}>
          <CardMedia aspectRatio={aspectRatio}>
            <div
              className={cn(
                'bg-muted w-full rounded-(--product-card-border-corner-radius)',
                aspectRatio === 'square' && 'aspect-square',
                aspectRatio === 'portrait' && 'aspect-[4/5]',
                aspectRatio === 'video' && 'aspect-video',
                aspectRatio === 'auto' && 'aspect-none',
              )}
            />
          </CardMedia>
          <CardContent className="text-muted-foreground/0 p-3 md:px-6 md:py-4">
            <div className="text-lg">
              <span className="rounded-sm">Skeleton product title</span>
            </div>
            <div className={priceClass}>
              <span className="rounded-sm text-sm md:text-base">
                Skeleton price
              </span>
            </div>
          </CardContent>
        </Card>
      ) : null}
    </>
  );
}

function ProductCardVariants({
  variants,
}: {
  // Minimal shape so a hovered sibling colour's variants (title + availability
  // only) can be shown in place of the card's own.
  variants?: null | {availableForSale: boolean; title: string}[];
}) {
  return (
    <>
      {variants?.map((variant, idx) => {
        // Display the short size code ("XS"), not Shopify's long-form title
        // ("X-Small"). The strike sizing keys off the rendered label so the
        // sold-out line still fits the shorter text.
        const label = abbreviateSize(variant.title);

        return (
          <h4 key={`variant-${idx}`} className={'inline text-base'}>
            {variant.availableForSale ? (
              label
            ) : (
              <span className={cn(['strike', label.length < 4 && 'small'])}>
                {label}
              </span>
            )}
          </h4>
        );
      })}
    </>
  );
}
