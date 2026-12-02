import { NextResponse, type NextRequest } from 'next/server';
import { getAddOns, getProductsByIds } from '@/lib/data';

/**
 * GET /api/shop/products?ids=p-001,p-002
 * (Under /api/shop so it never clashes with the API's own /api/products when both
 * share one domain; see vercel.json.)
 * Current products (and add-on prices) for client code that only knows ids:
 * the wishlist page, and the checkout's price re-check.
 */
export async function GET(request: NextRequest) {
  const ids = (request.nextUrl.searchParams.get('ids') ?? '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean)
    .slice(0, 100);

  const [products, addOns] = await Promise.all([
    ids.length > 0 ? getProductsByIds(ids) : [],
    getAddOns(),
  ]);
  return NextResponse.json({ products, addOns });
}
