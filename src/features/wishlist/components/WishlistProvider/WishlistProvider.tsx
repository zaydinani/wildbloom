'use client';

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { z } from 'zod';
import { createPersistentStore } from '@/lib/persistentStore';

const wishlistStore = createPersistentStore<string[]>({
  key: 'wildbloom:wishlist:v1',
  initial: [],
  parse: (value) => {
    const result = z.array(z.string()).safeParse(value);
    return result.success ? [...new Set(result.data)] : null;
  },
});

interface WishlistContextValue {
  /** Product ids, most recently added first. */
  ids: string[];
  count: number;
  has: (productId: string) => boolean;
  /** Adds or removes; returns true when the product is now in the wishlist. */
  toggle: (productId: string) => boolean;
  remove: (productId: string) => void;
  clear: () => void;
}

const WishlistContext = createContext<WishlistContextValue | null>(null);

/** Wishlist of product ids, persisted in localStorage. */
export function WishlistProvider({ children }: { children: ReactNode }) {
  const ids = useSyncExternalStore(
    wishlistStore.subscribe,
    wishlistStore.getSnapshot,
    wishlistStore.getServerSnapshot,
  );

  const toggle = useCallback((productId: string) => {
    const adding = !wishlistStore.getSnapshot().includes(productId);
    wishlistStore.setState((current) =>
      adding ? [productId, ...current] : current.filter((id) => id !== productId),
    );
    return adding;
  }, []);

  const remove = useCallback((productId: string) => {
    wishlistStore.setState((current) => current.filter((id) => id !== productId));
  }, []);

  const clear = useCallback(() => wishlistStore.setState(() => []), []);

  const value = useMemo<WishlistContextValue>(
    () => ({
      ids,
      count: ids.length,
      has: (productId) => ids.includes(productId),
      toggle,
      remove,
      clear,
    }),
    [ids, toggle, remove, clear],
  );

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist(): WishlistContextValue {
  const context = useContext(WishlistContext);
  if (!context) throw new Error('useWishlist must be used inside <WishlistProvider>.');
  return context;
}
