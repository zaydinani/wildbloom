import { SaveSwitch } from '../../components/SaveSwitch';

export type ProductToggleProps = {
  productId: string;
  field: 'inStock' | 'featured';
  value: boolean;
  /** Accessible name, e.g. "In stock: Jardin d'été". */
  label: string;
  onText: string;
  offText: string;
};

/** A switch in the products list (stock, featured), saved as soon as it's flipped. */
export function ProductToggle({ productId, ...props }: ProductToggleProps) {
  return <SaveSwitch path={`/admin/products/${encodeURIComponent(productId)}`} {...props} />;
}
