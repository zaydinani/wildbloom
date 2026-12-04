import { unstable_rethrow } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { Section } from '@/components/layout';
import { NotFoundHero } from '@/features/shell/NotFoundHero';
import { ShopProductGrid } from '@/features/products/components/ShopProductGrid';
import { getFeaturedProducts } from '@/lib/data';

/** Localized 404, shown for unknown URLs (see [...rest]/page.tsx) and notFound() calls. */
export default async function NotFound() {
  const t = await getTranslations('notFound');
  // Suggestions are a bonus: with the API down, the 404 still renders without them.
  const products = await getFeaturedProducts(4).catch((error: unknown) => {
    unstable_rethrow(error);
    return [];
  });

  return (
    <>
      <NotFoundHero />
      {products.length > 0 && (
        <Section title={t('suggestions')} containerSize="xl" tone="muted">
          <ShopProductGrid products={products} />
        </Section>
      )}
    </>
  );
}
