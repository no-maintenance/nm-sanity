import type {SectionOfType} from 'types';
import type {ProductVariantFragmentFragment} from 'types/shopify/storefrontapi.generated';

import {stegaClean} from '@sanity/client/stega';
import {flattenConnection} from '@shopify/hydrogen';
import {useProduct} from '@shopify/hydrogen-react';

import {useSanityThemeContent} from '~/hooks/use-sanity-theme-content';
import {useSelectedVariant} from '~/hooks/use-selected-variant';
import {useUiStrings} from '~/lib/ui-strings';
import {cn} from '~/lib/utils';
import {useRootLoaderData} from '~/root';

import {VariantPrice} from '../product/variant-price';
import {useProductVariants} from '../sections/product-information-section';

export type PriceBlockProps = NonNullable<
  SectionOfType<'productInformationSection'>['richtext']
>[number] & {
  _type: 'price';
  showShopifyBrand?: boolean;
};

export function PriceBlock(props: PriceBlockProps) {
  const {product} = useProduct();
  const variantsContextData = useProductVariants();

  if (!product) return null;

  if (variantsContextData?.variants) {
    return (
      <Layout>
        <VariantPrice showShopifyBrand={props.showShopifyBrand} variants={variantsContextData?.variants} />
        {/* <ProductBadges variants={variantsContextData?.variants} /> */}
      </Layout>
    );
  }

  const variants = product?.variants?.nodes?.length
    ? (flattenConnection(product.variants) as ProductVariantFragmentFragment[])
    : [];

  return (
    <Layout>
      <VariantPrice showShopifyBrand={props.showShopifyBrand} variants={variants} />
      {/* <ProductBadges variants={variants} /> */}
    </Layout>
  );
}

function Layout({children}: {children: React.ReactNode}) {
  return <div className="flex items-center gap-3">{children}</div>;
}

// "2027-01-07" -> "1/7" (no zero padding, no year), parsed as plain text so
// the day never shifts with the viewer's time zone.
export function formatShippingBeginsDate(isoDate: string): string {
  const [, month, day] = isoDate.split('-');
  return `${Number(month)}/${Number(day)}`;
}

export function ProductBadges({
  compact,
  layout,
  shippingBeginsDate,
  variants,
}: {
  /** Narrow cards (2-up on phones): smaller shipping-label type so it fits. */
  compact?: boolean;
  layout?: 'card';
  /** ISO date from Sanity's product "Shipping label"; renders the black pill. */
  shippingBeginsDate?: null | string;
  variants: ProductVariantFragmentFragment[];
}) {
  const {sanityRoot} = useRootLoaderData();
  const data = sanityRoot?.data;
  const t = useUiStrings();
  const {themeContent} = useSanityThemeContent();
  const selectedVariant = useSelectedVariant({variants});
  const isSoldOut = !selectedVariant?.availableForSale;
  const isOnSale =
    selectedVariant?.price?.amount &&
    selectedVariant?.compareAtPrice?.amount &&
    parseFloat(selectedVariant?.price?.amount) <
      parseFloat(selectedVariant?.compareAtPrice?.amount);
  const badgesPosition = stegaClean(data?.settings?.badgesPosition);

  return (
    <div
      className={cn(
        // gap-x-0: the only horizontal space between pills is each badge's
        // 3px side margin (so ~6px between two pills — a tight inset matching
        // the design). gap-y-1 still spaces wrapped rows.
        'flex flex-wrap items-center gap-x-0 gap-y-1',
        // Cap at the card's width so a long label + SALE wrap onto two rows
        // (aligned to the badges' side) instead of spilling off the image.
        layout === 'card' && 'absolute z-5 m-2 max-w-[calc(100%-1rem)]',
        layout === 'card' &&
          (badgesPosition === 'top_right' || badgesPosition === 'bottom_right')
          ? 'justify-end'
          : 'justify-start',
        layout === 'card' && badgesPosition === 'top_left' && 'top-0 left-0',
        layout === 'card' && badgesPosition === 'top_right' && 'top-0 right-0',
        layout === 'card' &&
          badgesPosition === 'bottom_left' &&
          'bottom-0 left-0',
        layout === 'card' &&
          badgesPosition === 'bottom_right' &&
          'right-0 bottom-0',
        layout === 'card' && !badgesPosition && 'bottom-0 left-0',
      )}
    >
      {shippingBeginsDate && (
        // 21px, not the SALE pill's 22px box: the SALE artwork's top/bottom rows are
        // feathered, so its visible red pill measures ~21px on screen — match that
        // (pixel-measured 44 vs 42 device px at 2x before this change). Same 3px
        // inset; the row's items-center keeps both pills on one centre.
        <span
          className={cn(
            // text-[11.3px] (not text-xs/12px) so the uppercase letters match
            // the SALE badge image's cap-height (~8px); measured SHIPS was ~6%
            // taller at 12px.
            'm-[3px] inline-flex h-[21px] items-center rounded-full bg-black px-3 text-[11.3px] font-semibold uppercase whitespace-nowrap text-white select-none',
            compact && 'max-sm:px-2 max-sm:text-[10px]',
          )}
          data-type="shipping-label"
        >
          {t.ships} {formatShippingBeginsDate(shippingBeginsDate)}
        </span>
      )}
      {isOnSale && !isSoldOut && (
        // Daniel's supplied artwork (the pill cropped losslessly from his
        // 3000px file, 244×102). Drawn at the old text badge's 22px height
        // and the same 3px inset as the other pills.
        <img
          alt={themeContent?.product?.sale || 'Sale'}
          className="m-[3px] select-none"
          data-type="sale-badge"
          // Inline so the global responsive-image rules can't stretch it.
          style={{height: 22, width: 'auto', maxWidth: 'none'}}
          decoding="async"
          draggable={false}
          height={102}
          src="/sale-badge.png"
          width={244}
        />
      )}
      {isSoldOut && (
        // Daniel's supplied artwork (the pill cropped losslessly from his
        // 3000px file, 376×92). This pill's "NOTIFY ME" letters fill a larger
        // share of its height (0.413) than the SALE pill's letters do (0.363),
        // so at an equal 22px height its text reads bigger. Drawn at 19.3px
        // instead, its letters match the SALE badge's on-screen cap-height
        // (~8px). Same 3px inset as the other pills.
        <img
          alt={
            themeContent?.product?.soldOutProductBadge ||
            themeContent?.product?.soldOut ||
            'Notify me'
          }
          className="m-[3px] select-none"
          data-type="sold-out-badge"
          // Inline so the global responsive-image rules can't stretch it.
          style={{height: 19.3, width: 'auto', maxWidth: 'none'}}
          decoding="async"
          draggable={false}
          height={92}
          src="/notify-me.png"
          width={376}
        />
      )}
    </div>
  );
}
