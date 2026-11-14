import { getTranslations } from 'next-intl/server';
import { Section } from '@/components/layout';
import { NotFoundHero } from '@/features/shell/NotFoundHero';
import { ShopProductGrid } from '@/features/products/components/ShopProductGrid';
import { getFeaturedProducts } from '@/lib/data';

/** Localized 404, shown for unknown URLs (see [...rest]/page.tsx) and notFound() calls. */
export default async function NotFound() {
  const t = await getTranslations('notFound');
  const products = await getFeaturedProducts(4);

  return (
    <>
      <NotFoundHero />
      <Section title={t('suggestions')} containerSize="xl" tone="muted">
        <ShopProductGrid products={products} />
      </Section>
    </>
  );
}
