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

/**
 * Cart lines store prices from when they were added. Before an order is placed,
 * compare them with the current catalogue and fix what changed.
 */
export async function revalidateCart(lines: CartLine[]): Promise<CartRevalidation> {
  const ids = [...new Set(lines.map((line) => line.productId))];
  const response = await fetch(`/api/products?ids=${encodeURIComponent(ids.join(','))}`);
  if (!response.ok) throw new Error('Could not load current prices.');
  const { products, addOns } = (await response.json()) as { products: Product[]; addOns: AddOn[] };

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
