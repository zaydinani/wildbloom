'use client';

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import {
  cartItemCount,
  cartLineKey,
  cartSubtotal,
  MAX_LINE_QUANTITY,
  type CartLine,
} from '@/lib/cart';
import type { AddOn, Product, VariantSize } from '@/lib/data/types';
import { getVariant, hasSizeChoice } from '@/lib/product';
import { siteConfig } from '@/config/site.config';
import type { Money } from '@/config/types';
import { cartStore } from '../../cartStore';

export interface AddToCartInput {
  product: Product;
  size: VariantSize;
  addOns: AddOn[];
  quantity: number;
}

interface CartContextValue {
  lines: CartLine[];
  /** Total number of items (sum of quantities). */
  itemCount: number;
  subtotal: Money;
  zoneId: string | undefined;
  setZone: (zoneId: string | undefined) => void;
  /** Adds a line, or increases the quantity of an identical one. Returns the line. */
  addItem: (input: AddToCartInput) => CartLine;
  updateQuantity: (key: string, quantity: number) => void;
  removeItem: (key: string) => void;
  /** Overwrites all lines (used after re-checking prices at checkout). */
  replaceLines: (lines: CartLine[]) => void;
  clear: () => void;
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function toLine({ product, size, addOns, quantity }: AddToCartInput): CartLine {
  const variant = getVariant(product, size) ?? product.variants[0]!;
  const image = product.images[0];
  return {
    key: cartLineKey(
      product.id,
      variant.id,
      addOns.map((addOn) => addOn.id),
    ),
    productId: product.id,
    slug: product.slug,
    name: product.name,
    image: image ? { src: image.src, alt: image.alt } : { src: '', alt: product.name },
    size: variant.id,
    showSize: hasSizeChoice(product),
    unitPrice: variant.price,
    addOns: addOns.map(({ id, name, price }) => ({ id, name, price })),
    quantity: Math.min(quantity, MAX_LINE_QUANTITY),
  };
}

/** Cart state (persisted in localStorage) and the cart drawer's open state. */
export function CartProvider({ children }: { children: ReactNode }) {
  const state = useSyncExternalStore(
    cartStore.subscribe,
    cartStore.getSnapshot,
    cartStore.getServerSnapshot,
  );
  const [isDrawerOpen, setDrawerOpen] = useState(false);

  const addItem = useCallback((input: AddToCartInput) => {
    const line = toLine(input);
    cartStore.setState((current) => {
      const existing = current.lines.find((candidate) => candidate.key === line.key);
      return {
        ...current,
        lines: existing
          ? current.lines.map((candidate) =>
              candidate.key === line.key
                ? {
                    ...candidate,
                    quantity: Math.min(candidate.quantity + line.quantity, MAX_LINE_QUANTITY),
                  }
                : candidate,
            )
          : [...current.lines, line],
      };
    });
    return line;
  }, []);

  const updateQuantity = useCallback((key: string, quantity: number) => {
    cartStore.setState((current) => ({
      ...current,
      lines:
        quantity < 1
          ? current.lines.filter((line) => line.key !== key)
          : current.lines.map((line) =>
              line.key === key
                ? { ...line, quantity: Math.min(quantity, MAX_LINE_QUANTITY) }
                : line,
            ),
    }));
  }, []);

  const removeItem = useCallback((key: string) => {
    cartStore.setState((current) => ({
      ...current,
      lines: current.lines.filter((line) => line.key !== key),
    }));
  }, []);

  const replaceLines = useCallback((lines: CartLine[]) => {
    cartStore.setState((current) => ({ ...current, lines }));
  }, []);

  const clear = useCallback(() => {
    cartStore.setState((current) => ({ ...current, lines: [] }));
  }, []);

  const setZone = useCallback((zoneId: string | undefined) => {
    cartStore.setState((current) => ({ ...current, zoneId }));
  }, []);

  const value = useMemo<CartContextValue>(
    () => ({
      lines: state.lines,
      itemCount: cartItemCount(state.lines),
      subtotal: cartSubtotal(state.lines, siteConfig.currency.code),
      zoneId: state.zoneId,
      setZone,
      addItem,
      updateQuantity,
      removeItem,
      replaceLines,
      clear,
      isDrawerOpen,
      openDrawer: () => setDrawerOpen(true),
      closeDrawer: () => setDrawerOpen(false),
    }),
    [state, isDrawerOpen, setZone, addItem, updateQuantity, removeItem, replaceLines, clear],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used inside <CartProvider>.');
  return context;
}
