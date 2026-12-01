import { slugify, type Locale } from '@wildbloom/shared';
import { HttpError } from './httpError';

/**
 * The slug to store for one language. A typed slug must be free (409
 * SLUG_TAKEN otherwise); an empty one is made from the name, with -2, -3…
 * added until it is free. `isFree` says whether no other row uses a slug.
 */
export async function pickSlug(options: {
  locale: Locale;
  requested: string;
  name: string;
  fallback: string;
  isFree: (slug: string) => Promise<boolean>;
}): Promise<string> {
  const { locale, requested, name, fallback, isFree } = options;
  if (requested) {
    if (!(await isFree(requested))) {
      throw new HttpError(409, 'SLUG_TAKEN', `This ${locale} slug is already used.`, {
        locale,
        slug: requested,
      });
    }
    return requested;
  }
  const base = slugify(name) || fallback;
  for (let suffix = 1; ; suffix += 1) {
    const candidate = suffix === 1 ? base : `${base}-${suffix}`;
    if (await isFree(candidate)) return candidate;
  }
}
