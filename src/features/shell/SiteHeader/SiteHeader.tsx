import { Header } from '@/components/layout';
import { SiteHeaderActions } from '../SiteHeaderActions';

/** The header with the shop's wishlist and cart links. */
export function SiteHeader() {
  return <Header actions={<SiteHeaderActions />} />;
}
