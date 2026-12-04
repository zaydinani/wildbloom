/*
 * Fills the database with the storefront's current mock data (catalogue, time
 * slots, shop settings) and creates the owner account. Run: `npm run db:seed`.
 *
 * Safe to run again: every row is upserted by a stable key, so a second run
 * updates rows in place instead of duplicating them. The owner's password is
 * only set when the account is created, so a re-run never resets it.
 */
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { z } from 'zod';
import { siteConfig } from '@/config/site.config';
import { addOns, categories, colors, flowerTypes, occasions, products } from '@/lib/data/catalogue';
import enMessages from '@/messages/en.json';
import frMessages from '@/messages/fr.json';
import { locales, type Localized, type VariantSize as ShopSize } from '@wildbloom/shared';
import { hashPassword } from '../src/lib/password';
import { PrismaClient, type Prisma, VariantSize } from '../src/generated/prisma/client';

const seedEnv = z
  .object({
    DATABASE_URL: z.string().min(1),
    SEED_ADMIN_EMAIL: z.email(),
    SEED_ADMIN_PASSWORD: z.string().min(12, 'Use at least 12 characters.'),
    // Optional STAFF account (both or neither).
    SEED_STAFF_EMAIL: z.union([z.literal(''), z.email()]).optional(),
    SEED_STAFF_PASSWORD: z
      .union([z.literal(''), z.string().min(12, 'Use at least 12 characters.')])
      .optional(),
  })
  .refine((env) => !env.SEED_STAFF_EMAIL === !env.SEED_STAFF_PASSWORD, {
    message: 'Set both SEED_STAFF_EMAIL and SEED_STAFF_PASSWORD, or neither.',
  })
  // The example password from .env.example must never become a real owner's password.
  .refine(
    (env) =>
      process.env.NODE_ENV !== 'production' || env.SEED_ADMIN_PASSWORD !== 'change-me-please-123',
    { message: 'Set a real SEED_ADMIN_PASSWORD in production (not the example one).' },
  )
  .parse(process.env);

const sizeLabels: Localized<Record<ShopSize, string>> = {
  fr: frMessages.product.sizes,
  en: enMessages.product.sizes,
};

const sizeEnum: Record<ShopSize, VariantSize> = {
  classic: VariantSize.CLASSIC,
  deluxe: VariantSize.DELUXE,
  grand: VariantSize.GRAND,
};

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: seedEnv.DATABASE_URL }),
});

type Tx = Prisma.TransactionClient;

async function seedTaxonomy(tx: Tx) {
  for (const [sortOrder, category] of categories.entries()) {
    const data = { imageUrl: category.image.src, sortOrder };
    await tx.category.upsert({
      where: { id: category.id },
      create: { id: category.id, ...data },
      update: data,
    });
    for (const locale of locales) {
      const text = {
        name: category.name[locale],
        slug: category.slug,
        description: category.description[locale],
        imageAlt: category.image.alt[locale],
      };
      await tx.categoryTranslation.upsert({
        where: { categoryId_locale: { categoryId: category.id, locale } },
        create: { categoryId: category.id, locale, ...text },
        update: text,
      });
    }
  }

  for (const [sortOrder, occasion] of occasions.entries()) {
    const data = { imageUrl: occasion.image.src, sortOrder };
    await tx.occasion.upsert({
      where: { id: occasion.id },
      create: { id: occasion.id, ...data },
      update: data,
    });
    for (const locale of locales) {
      const text = {
        name: occasion.name[locale],
        slug: occasion.slug,
        description: occasion.description[locale],
        imageAlt: occasion.image.alt[locale],
      };
      await tx.occasionTranslation.upsert({
        where: { occasionId_locale: { occasionId: occasion.id, locale } },
        create: { occasionId: occasion.id, locale, ...text },
        update: text,
      });
    }
  }

  for (const [sortOrder, flowerType] of flowerTypes.entries()) {
    await tx.flowerType.upsert({
      where: { id: flowerType.id },
      create: { id: flowerType.id, sortOrder },
      update: { sortOrder },
    });
    for (const locale of locales) {
      const name = flowerType.name[locale];
      await tx.flowerTypeTranslation.upsert({
        where: { flowerTypeId_locale: { flowerTypeId: flowerType.id, locale } },
        create: { flowerTypeId: flowerType.id, locale, name },
        update: { name },
      });
    }
  }

  for (const [sortOrder, color] of colors.entries()) {
    const data = { swatch: color.swatch, sortOrder };
    await tx.color.upsert({
      where: { id: color.id },
      create: { id: color.id, ...data },
      update: data,
    });
    for (const locale of locales) {
      const name = color.name[locale];
      await tx.colorTranslation.upsert({
        where: { colorId_locale: { colorId: color.id, locale } },
        create: { colorId: color.id, locale, name },
        update: { name },
      });
    }
  }
}

async function seedAddOns(tx: Tx) {
  for (const [sortOrder, addOn] of addOns.entries()) {
    const data = {
      price: addOn.price.amount,
      currency: addOn.price.currency,
      imageUrl: addOn.image.src,
      sortOrder,
    };
    await tx.addOn.upsert({
      where: { id: addOn.id },
      create: { id: addOn.id, ...data },
      update: data,
    });
    for (const locale of locales) {
      const text = {
        name: addOn.name[locale],
        description: addOn.description[locale],
        imageAlt: addOn.image.alt[locale],
      };
      await tx.addOnTranslation.upsert({
        where: { addOnId_locale: { addOnId: addOn.id, locale } },
        create: { addOnId: addOn.id, locale, ...text },
        update: text,
      });
    }
  }
}

async function seedProducts(tx: Tx) {
  for (const [sortOrder, product] of products.entries()) {
    const productId = product.id;
    const data = {
      basePrice: product.price.amount,
      currency: product.price.currency,
      inStock: product.inStock,
      featured: product.featured,
      sortOrder,
      tags: product.tags,
      createdAt: new Date(product.createdAt),
    };
    await tx.product.upsert({
      where: { id: productId },
      create: { id: productId, ...data },
      update: data,
    });

    for (const locale of locales) {
      const text = {
        name: product.name[locale],
        slug: product.slug,
        shortDescription: product.shortDescription[locale],
        description: product.description[locale],
      };
      await tx.productTranslation.upsert({
        where: { productId_locale: { productId, locale } },
        create: { productId, locale, ...text },
        update: text,
      });
    }

    for (const [variantOrder, variant] of product.variants.entries()) {
      const size = sizeEnum[variant.id];
      const variantData = {
        price: variant.price.amount,
        currency: variant.price.currency,
        sortOrder: variantOrder,
      };
      const { id: variantId } = await tx.productVariant.upsert({
        where: { productId_size: { productId, size } },
        create: { productId, size, ...variantData },
        update: variantData,
      });
      for (const locale of locales) {
        const text = {
          label: sizeLabels[locale][variant.id],
          details: variant.details?.[locale] ?? null,
        };
        await tx.productVariantTranslation.upsert({
          where: { variantId_locale: { variantId, locale } },
          create: { variantId, locale, ...text },
          update: text,
        });
      }
    }

    // Images have no natural key: a stable id per position keeps re-runs idempotent.
    for (const [position, image] of product.images.entries()) {
      const imageId = `${productId}-image-${position}`;
      await tx.productImage.upsert({
        where: { id: imageId },
        create: { id: imageId, productId, url: image.src, position },
        update: { url: image.src, position },
      });
      for (const locale of locales) {
        const alt = image.alt[locale];
        await tx.productImageTranslation.upsert({
          where: { imageId_locale: { imageId, locale } },
          create: { imageId, locale, alt },
          update: { alt },
        });
      }
    }

    // Links: replaced as a whole so a link removed from the mock data disappears too.
    await tx.productAddOn.deleteMany({ where: { productId } });
    await tx.productAddOn.createMany({
      data: product.addOnIds.map((addOnId) => ({ productId, addOnId })),
    });
    await tx.productCategory.deleteMany({ where: { productId } });
    await tx.productCategory.createMany({
      data: product.categoryIds.map((categoryId) => ({ productId, categoryId })),
    });
    await tx.productOccasion.deleteMany({ where: { productId } });
    await tx.productOccasion.createMany({
      data: product.occasionIds.map((occasionId) => ({ productId, occasionId })),
    });
    await tx.productFlowerType.deleteMany({ where: { productId } });
    await tx.productFlowerType.createMany({
      data: product.flowerTypeIds.map((flowerTypeId) => ({ productId, flowerTypeId })),
    });
    await tx.productColor.deleteMany({ where: { productId } });
    await tx.productColor.createMany({
      data: product.colorIds.map((colorId) => ({ productId, colorId })),
    });
  }
}

async function seedDelivery(tx: Tx) {
  const { delivery, contact, location } = siteConfig;

  for (const [sortOrder, slot] of delivery.timeSlots.entries()) {
    const data = { startTime: slot.start, endTime: slot.end, active: true, sortOrder };
    await tx.timeSlot.upsert({
      where: { key: slot.id },
      create: { key: slot.id, ...data },
      update: data,
    });
  }

  const settings = {
    shopName: siteConfig.name,
    currency: siteConfig.currency.code,
    deliveryFee: delivery.fee.amount,
    freeDeliveryAbove: delivery.freeAbove?.amount ?? null,
    sameDayCutoff: delivery.sameDayCutoff,
    maxDaysAhead: delivery.maxDaysAhead,
    leadTimeMinutes: delivery.leadTimeMinutes,
    closedDays: delivery.closedDays,
    timezone: siteConfig.timeZone,
    city: delivery.city,
    whatsappNumber: contact.whatsapp,
    phone: contact.phone,
    email: contact.email,
    streetAddress: location.streetAddress,
    postalCode: location.postalCode,
    localPhonePattern: location.localPhonePattern,
    // Copied into plain objects: Prisma's Json input type does not accept interfaces.
    openingHours: siteConfig.hours.map(({ days, opens, closes }) => ({ days, opens, closes })),
  };
  await tx.storeSettings.upsert({
    where: { id: 1 },
    create: { id: 1, ...settings },
    update: settings,
  });
}

/** Creates the account once; a re-run keeps its password (it may have been changed since). */
async function seedUser(
  tx: Tx,
  email: string,
  password: string,
  name: string,
  role: 'OWNER' | 'STAFF',
) {
  const address = email.toLowerCase();
  await tx.user.upsert({
    where: { email: address },
    create: { email: address, passwordHash: await hashPassword(password), name, role },
    update: { role, active: true },
  });
}

async function seedUsers(tx: Tx) {
  await seedUser(tx, seedEnv.SEED_ADMIN_EMAIL, seedEnv.SEED_ADMIN_PASSWORD, 'Owner', 'OWNER');
  if (seedEnv.SEED_STAFF_EMAIL && seedEnv.SEED_STAFF_PASSWORD) {
    await seedUser(tx, seedEnv.SEED_STAFF_EMAIL, seedEnv.SEED_STAFF_PASSWORD, 'Staff', 'STAFF');
  }
}

async function main() {
  // One transaction: a failure part-way leaves the database as it was.
  await prisma.$transaction(
    async (tx) => {
      await seedTaxonomy(tx);
      await seedAddOns(tx);
      await seedProducts(tx);
      await seedDelivery(tx);
      await seedUsers(tx);
    },
    // Hundreds of small queries: against a distant hosted database (e.g. Neon in
    // another continent) each one is a network round trip, so allow 15 minutes.
    { timeout: 900_000, maxWait: 60_000 },
  );

  const [productCount, userCount] = await Promise.all([
    prisma.product.count(),
    prisma.user.count(),
  ]);
  console.log(`Seed done: ${productCount} products, ${userCount} user(s).`);
}

try {
  await main();
} finally {
  await prisma.$disconnect();
}
