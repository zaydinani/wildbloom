import { ProductGrid, type ProductGridProps } from '@/components/commerce';
import { WishlistToggle } from '@/features/wishlist/components/WishlistToggle';

export type ShopProductGridProps = Omit<ProductGridProps, 'renderAction'>;

/** ProductGrid with a wishlist heart on every card. Use this in pages. */
export function ShopProductGrid(props: ShopProductGridProps) {
  return (
    <ProductGrid
      {...props}
      renderAction={(product) => (
        <WishlistToggle productId={product.id} productName={product.name} />
      )}
    />
  );
}
