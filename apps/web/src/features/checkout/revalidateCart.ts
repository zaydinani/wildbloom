import type { CartLine } from '@/lib/cart';
import type { AddOn, Product } from '@/lib/data/types';
import { isSameMoney } from '@/lib/money';
import { getVariant } from '@/lib/product';

export interface CartRevalidation {
  lines: CartLine[];
  /** Some prices differ from when the items were added. */
  pricesChanged: boolean;
  /** Names of lines dropped because the product or size no longer exists or is sold out. */
  removed: CartLine[];
}

/** Where current prices come from: the API directly (API mode) or this site's own route. */
export type PriceSource = { dataSource: 'mock' | 'api'; apiUrl: string };

async function getJson<T>(url: string): Promise<T> {
  // Never a cached answer: this check exists to catch prices that just changed.
  const response = await fetch(url, { cache: 'no-store' });
  if (!response.ok) throw new Error('Could not load current prices.');
  return (await response.json()) as T;
}

/** Current products and add-ons for these ids. */
async function loadCurrent(ids: string[], source: PriceSource) {
  const list = encodeURIComponent(ids.join(','));
  if (source.dataSource === 'api') {
    const [products, addOns] = await Promise.all([
      getJson<{ items: Product[] }>(`${source.apiUrl}/api/products?ids=${list}&limit=100`),
      getJson<{ items: AddOn[] }>(`${source.apiUrl}/api/add-ons`),
    ]);
    return { products: products.items, addOns: addOns.items };
  }
  return getJson<{ products: Product[]; addOns: AddOn[] }>(`/api/shop/products?ids=${list}`);
}

/**
 * Cart lines store prices from when they were added. Before an order is placed
 * (and, in API mode, when the cart opens), compare them with the current
 * catalogue and fix what changed.
 */
export async function revalidateCart(
  lines: CartLine[],
  source: PriceSource = { dataSource: 'mock', apiUrl: '' },
): Promise<CartRevalidation> {
  const ids = [...new Set(lines.map((line) => line.productId))];
  const { products, addOns } = await loadCurrent(ids, source);

  const removed: CartLine[] = [];
  let pricesChanged = false;

  const next = lines.flatMap((line) => {
    const product = products.find((candidate) => candidate.id === line.productId);
    const variant = product && getVariant(product, line.size);
    if (!product || !product.inStock || !variant) {
      removed.push(line);
      return [];
    }
    const lineAddOns = line.addOns.flatMap((addOn) => {
      const current = addOns.find((candidate) => candidate.id === addOn.id);
      return current ? [{ id: current.id, name: current.name, price: current.price }] : [];
    });
    const changed =
      !isSameMoney(variant.price, line.unitPrice) ||
      lineAddOns.length !== line.addOns.length ||
      lineAddOns.some((addOn, index) => !isSameMoney(addOn.price, line.addOns[index]!.price));
    if (changed) pricesChanged = true;
    return [{ ...line, unitPrice: variant.price, addOns: lineAddOns }];
  });

  return { lines: next, pricesChanged, removed };
}
