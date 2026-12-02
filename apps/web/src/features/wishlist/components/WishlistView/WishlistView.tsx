'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { ProductGrid } from '@/components/commerce';
import { Alert, Button, buttonStyles, Icon, Skeleton } from '@/components/ui';
import { useAddToCart } from '@/features/cart/useAddToCart';
import { Link } from '@/i18n/navigation';
import type { Product } from '@/lib/data/types';
import { useHydrated } from '@/lib/hooks/useHydrated';
import { getDefaultVariant } from '@/lib/product';
import { useWishlist } from '../WishlistProvider';
import { WishlistToggle } from '../WishlistToggle';
import styles from './WishlistView.module.scss';

/** Wishlist page: saved products with "move to cart", fetched from /api/shop/products. */
export function WishlistView() {
  const t = useTranslations('wishlist');
  const hydrated = useHydrated();
  const { ids, remove, clear } = useWishlist();
  const addToCart = useAddToCart();
  // Products fetched for a given id list; a stale list means a fetch is in flight.
  const [fetched, setFetched] = useState<{ key: string; products: Product[] } | null>(null);
  const idsKey = ids.join(',');
  const [failedKey, setFailedKey] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!hydrated || !idsKey) return;
    const controller = new AbortController();
    fetch(`/api/shop/products?ids=${encodeURIComponent(idsKey)}`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error('Could not load the wishlist.');
        return response.json() as Promise<{ products: Product[] }>;
      })
      .then(({ products }) => {
        setFailedKey(null);
        setFetched({ key: idsKey, products });
      })
      .catch(() => {
        // Aborting is routine (the list changed); anything else is worth telling the customer.
        if (!controller.signal.aborted) setFailedKey(idsKey);
      });
    return () => controller.abort();
  }, [hydrated, idsKey, attempt]);

  // Keep the wishlist order (most recent first) and drop ids that were removed meanwhile.
  const products = ids.flatMap(
    (id) => fetched?.products.find((product) => product.id === id) ?? [],
  );
  const loading = !hydrated || (ids.length > 0 && fetched === null);

  // With nothing to show, a failed request would otherwise leave the skeletons up forever.
  if (failedKey === idsKey && fetched === null) {
    return (
      <Alert variant="danger" title={t('loadErrorTitle')}>
        <p>{t('loadErrorText')}</p>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setFailedKey(null);
            setAttempt((current) => current + 1);
          }}
        >
          {t('retry')}
        </Button>
      </Alert>
    );
  }

  if (loading) {
    return (
      <div className={styles.wishlistViewSkeletons} aria-busy="true">
        {[0, 1, 2, 3].map((index) => (
          <Skeleton key={index} variant="rect" height="18rem" />
        ))}
      </div>
    );
  }

  if (ids.length === 0) {
    return (
      <div className={styles.wishlistViewEmpty}>
        <span className={styles.wishlistViewEmptyIcon}>
          <Icon name="heart" size="lg" />
        </span>
        <h2 className={styles.wishlistViewEmptyTitle}>{t('emptyTitle')}</h2>
        <p className={styles.wishlistViewEmptyText}>{t('emptyText')}</p>
        <Link href="/shop" className={buttonStyles({ size: 'lg' })}>
          {t('browse')}
        </Link>
      </div>
    );
  }

  return (
    <div className={styles.wishlistView}>
      <div className={styles.wishlistViewToolbar}>
        <p className={styles.wishlistViewCount}>{t('count', { count: ids.length })}</p>
        <Button variant="ghost" size="sm" iconStart="trash" onClick={clear}>
          {t('clear')}
        </Button>
      </div>
      <ProductGrid
        products={products}
        renderAction={(product) => (
          <WishlistToggle productId={product.id} productName={product.name} />
        )}
        renderFooter={(product) => (
          <Button
            size="sm"
            variant="outline"
            fullWidth
            iconStart="bag"
            disabled={!product.inStock}
            onClick={() => {
              addToCart({
                product,
                size: getDefaultVariant(product).id,
                addOns: [],
                quantity: 1,
              });
              remove(product.id);
            }}
          >
            {product.inStock ? t('moveToCart') : t('soldOut')}
          </Button>
        )}
      />
    </div>
  );
}
