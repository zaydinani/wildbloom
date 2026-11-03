'use client';

import { Header } from '@/components/layout';
import { useCart } from '@/features/cart/CartProvider';
import { useWishlist } from '@/features/wishlist/WishlistProvider';

/** Header wired to the cart and wishlist: live counts, cart icon opens the drawer. */
export function SiteHeader() {
  const { itemCount, openDrawer } = useCart();
  const { count } = useWishlist();
  return <Header cartCount={itemCount} wishlistCount={count} onCartClick={openDrawer} />;
}
