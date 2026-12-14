import type {Storefront} from '@shopify/hydrogen';
import type {
  COLLECTION_QUERYResult,
  PAGE_QUERYResult,
  PRODUCT_QUERYResult,
  ROOT_QUERYResult,
} from 'types/sanity/sanity.generated';
import type {
  CollectionsQuery,
  FeaturedCollectionQuery,
  FeaturedProductQuery,
} from 'types/shopify/storefrontapi.generated';

import {CacheShort, getPaginationVariables, parseGid} from '@shopify/hydrogen';

import {
  COLLECTION_PRODUCT_GRID_QUERY,
  COLLECTION_SIZES_QUERY,
  COLLECTIONS_QUERY,
  FEATURED_COLLECTION_QUERY,
  FEATURED_PRODUCT_QUERY,
  RECOMMENDED_PRODUCTS_QUERY,
} from '~/data/shopify/queries';

import {getFiltersFromParam} from './shopify-collection';

type SanityPageData = PAGE_QUERYResult;
type SanityProductData = PRODUCT_QUERYResult;
type SanityCollectionData = COLLECTION_QUERYResult;
type SanityRootData = ROOT_QUERYResult;
type PromiseResolverArgs = {
  collectionId?: string;
  document: {
    data:
      | SanityCollectionData
      | SanityPageData
      | SanityProductData
      | SanityRootData;
  };
  productId?: string;
  request: Request;
  storefront: Storefront;
};

/**
 * Looks for promises in a list of sections of the given Sanity document.
 * For example if a Sanity page contains a **Featured Collection Section**, a promise to fetch
 * the `collection` data is needed. The promise will be resolved within the component.
 */
export function resolveShopifyPromises({
  collectionId,
  document,
  productId,
  request,
  storefront,
}: PromiseResolverArgs) {
  const featuredCollectionPromise = resolveFeaturedCollectionPromise({
    document,
    request,
    storefront,
  });

  const collectionListPromise = resolveCollectionListPromise({
    document,
    request,
    storefront,
  });

  const featuredProductPromise = resolveFeaturedProductPromise({
    document,
    request,
    storefront,
  });

  const relatedProductsPromise = resolveRelatedProductsPromise({
    document,
    productId,
    request,
    storefront,
  });

  const collectionProductGridPromise = resolveCollectionProductGridPromise({
    collectionId,
    document,
    request,
    storefront,
  });

  const collectionSizesPromise = resolveCollectionSizesPromise({
    collectionId,
    document,
    storefront,
  });

  // Add support for product swimlane section
  const productSwimlaneSectionPromise = resolveProductSwimlaneSectionPromise({
    document,
    request,
    storefront,
  });

  return {
    collectionListPromise,
    collectionProductGridPromise,
    collectionSizesPromise,
    featuredCollectionPromise,
    featuredProductPromise,
    relatedProductsPromise,
    productSwimlaneSectionPromise,
  };
}

function getSections(document: {
  data:
    | SanityCollectionData
    | SanityPageData
    | SanityProductData
    | SanityRootData;
}) {
  if (document.data?._type === 'root') {
    return document.data.footer?.sections;
  }

  if (document?.data?._type === 'page' || document?.data?._type === 'home') {
    return document.data.sections;
  }

  if (document?.data?._type === 'product') {
    return (
      document.data?.product?.template?.sections ||
      document.data?.defaultProductTemplate?.sections
    );
  }

  if (document?.data?._type === 'collection') {
    return (
      document.data?.collection?.template?.sections ||
      document.data?.defaultCollectionTemplate?.sections
    );
  }

  return [];
}

function resolveFeaturedCollectionPromise({
  document,
  storefront,
}: PromiseResolverArgs) {
  const promises: Promise<FeaturedCollectionQuery>[] = [];

  const sections = getSections(document);

  for (const section of sections || []) {
    if (section._type === 'featuredCollectionSection') {
      const gid = section.collection?.store?.gid;
      const first = section.maxProducts || 3;

      if (!gid) {
        return undefined;
      }

      const promise = storefront.query(FEATURED_COLLECTION_QUERY, {
        variables: {
          country: storefront.i18n.country,
          first,
          id: gid,
          language: storefront.i18n.language,
        },
      });

      promises.push(promise);
    }
  }

  /**
   * Promise.allSettled is used to resolve all promises even if one of them fails.
   * This is useful when a page contains multiple sections that fetch data from Shopify.
   * If one of the promises fails, the page will still be rendered and only
   * the section that failed will be empty.
   */
  const featuredCollectionPromise = Promise.allSettled(promises);

  return featuredCollectionPromise;
}

function resolveCollectionListPromise({
  document,
  storefront,
}: PromiseResolverArgs) {
  const promises: Promise<CollectionsQuery>[] = [];

  const sections = getSections(document);

  for (const section of sections || []) {
    if (section._type === 'collectionListSection') {
      const first = section.collections?.length;
      const ids = section.collections?.map(
        (collection) => parseGid(collection.store?.gid || undefined).id,
      );
      const query = ids?.map((id) => `(id:${id})`).join(' OR ');

      if (!ids?.length || !first) {
        return undefined;
      }

      const promise = storefront.query(COLLECTIONS_QUERY, {
        variables: {
          country: storefront.i18n.country,
          first,
          language: storefront.i18n.language,
          query,
        },
      });

      promises.push(promise);
    }
  }

  /**
   * Promise.allSettled is used to resolve all promises even if one of them fails.
   * This is useful when a page contains multiple sections that fetch data from Shopify.
   * If one of the promises fails, the page will still be rendered and only
   * the section that failed will be empty.
   */
  const collectionListPromise = Promise.allSettled(promises);

  return collectionListPromise;
}

function resolveFeaturedProductPromise({
  document,
  storefront,
}: PromiseResolverArgs) {
  const promises: Promise<FeaturedProductQuery>[] = [];

  const sections = getSections(document);

  for (const section of sections || []) {
    if (section._type === 'featuredProductSection') {
      const gid = section.product?.store?.gid;

      if (!gid) {
        return undefined;
      }

      const promise = storefront.query(FEATURED_PRODUCT_QUERY, {
        variables: {
          country: storefront.i18n.country,
          id: gid,
          language: storefront.i18n.language,
        },
      });

      promises.push(promise);
    }
  }

  /**
   * Promise.allSettled is used to resolve all promises even if one of them fails.
   * This is useful when a page contains multiple sections that fetch data from Shopify.
   * If one of the promises fails, the page will still be rendered and only
   * the section that failed will be empty.
   */
  const featuredProductPromise = Promise.allSettled(promises);

  return featuredProductPromise;
}

async function resolveRelatedProductsPromise({
  document,
  productId,
  storefront,
}: PromiseResolverArgs) {
  let promise;

  if (document.data?._type !== 'product' || !productId) {
    return null;
  }

  const sections = getSections(document);

  for (const section of sections || []) {
    if (section._type === 'relatedProductsSection') {
      promise = storefront.query(RECOMMENDED_PRODUCTS_QUERY, {
        variables: {
          count: section.maxProducts || 6,
          country: storefront.i18n.country,
          language: storefront.i18n.language,
          productId,
        },
      });
    }
  }

  return promise || null;
}

async function resolveCollectionSizesPromise({
  collectionId,
  document,
  storefront,
}: Pick<PromiseResolverArgs, 'collectionId' | 'document' | 'storefront'>) {
  if (document.data?._type !== 'collection' || !collectionId) {
    return null;
  }

  const sections = getSections(document);
  const hasProductGrid = sections?.some(
    (section) => section._type === 'collectionProductGridSection',
  );
  if (!hasProductGrid) {
    return null;
  }

  return storefront.query(COLLECTION_SIZES_QUERY, {
    variables: {
      country: storefront.i18n.country,
      id: collectionId,
      language: storefront.i18n.language,
    },
  });
}

async function resolveCollectionProductGridPromise({
  collectionId,
  document,
  request,
  storefront,
}: PromiseResolverArgs) {
  let promise;

  if (document.data?._type !== 'collection' || !collectionId) {
    return null;
  }

  const sections = getSections(document);
  const searchParams = new URL(request.url).searchParams;
  const {filters, reverse, sortKey} = getFiltersFromParam(searchParams);

  for (const section of sections || []) {
    if (section._type === 'collectionProductGridSection') {
      const paginationVariables = getPaginationVariables(request, {
        pageBy: section.productsPerPage || 8,
      });

      promise = storefront.query(COLLECTION_PRODUCT_GRID_QUERY, {
        // Short cache (maxAge 1s, SWR 9s) instead of the storefront default
        // (SWR ~24h): product prices / SALE state must reflect Shopify within
        // seconds, so a cleared discount can't keep showing a stale compare-at
        // price on the cards for up to a day.
        cache: CacheShort(),
        variables: {
          ...paginationVariables,
          country: storefront.i18n.country,
          filters,
          id: collectionId,
          language: storefront.i18n.language,
          reverse,
          sortKey,
        },
      });
    }
  }

  return promise || null;
}

/**
 * Resolve collection data for product swimlane sections
 */
function resolveProductSwimlaneSectionPromise({
  document,
  storefront,
}: PromiseResolverArgs) {
  const promises: Promise<FeaturedCollectionQuery>[] = [];

  const sections = getSections(document);

  for (const section of sections || []) {
    if (section._type === 'productSwimlaneSection' && section.source === 'collection') {
      const gid = section.collection?.store?.gid;
      const first = section.maxProducts || 12;

      if (!gid) {
        continue;
      }

      const promise = storefront.query(FEATURED_COLLECTION_QUERY, {
        variables: {
          country: storefront.i18n.country,
          first,
          id: gid,
          language: storefront.i18n.language,
        },
      });

      promises.push(promise);
    }
  }
  
  if (promises.length === 0) {
    return undefined;
  }

  /**
   * Promise.allSettled is used to resolve all promises even if one of them fails.
   * This ensures all swimlane sections will be rendered properly even if one fails.
   */
  return Promise.allSettled(promises);
}
