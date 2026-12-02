import type { AdminAddOn, AdminDeliverySettings, AdminTaxonomyItem } from '@wildbloom/shared';
import { describe, expect, it } from 'vitest';
import {
  addOnToValues,
  catalogLocaleHasErrors,
  emptyAddOnValues,
  emptyTaxonomyValues,
  taxonomyToValues,
  uploaderAltErrors,
  valuesToAddOnInput,
  valuesToTaxonomyInput,
} from '@/features/admin/catalog/catalogForm';
import {
  customerSortHref,
  customersHref,
  parseCustomerQuery,
} from '@/features/admin/customers/customerQuery';
import { formErrorCode, toFieldErrors } from '@/features/admin/formErrors';
import {
  deliveryToValues,
  emptySlotValues,
  moveSlot,
  storeToValues,
  valuesToDeliveryRules,
  valuesToStoreSettings,
  valuesToTimeSlot,
} from '@/features/admin/settings/settingsForm';
import { AdminApiError } from '@/lib/admin-api';
import { z } from 'zod';

const IMAGE = 'https://api.shop.test/uploads/a.png';

describe('category and occasion form', () => {
  const filled = () => {
    const values = emptyTaxonomyValues();
    values.translations.fr = { name: 'Roses', slug: '', description: 'Des roses.' };
    values.translations.en = { name: 'Roses', slug: '', description: 'Roses.' };
    values.images = [{ url: IMAGE, alt: { fr: 'Roses rouges', en: 'Red roses' } }];
    values.sortOrder = '3';
    return values;
  };

  it('sends the photo alt texts with the other texts of each language', () => {
    expect(valuesToTaxonomyInput(filled()).input).toEqual({
      translations: {
        fr: { name: 'Roses', slug: '', description: 'Des roses.', imageAlt: 'Roses rouges' },
        en: { name: 'Roses', slug: '', description: 'Roses.', imageAlt: 'Red roses' },
      },
      imageUrl: IMAGE,
      sortOrder: 3,
    });
  });

  it('shows errors where the fields are: alt texts under the photo, a missing photo as such', () => {
    const values = filled();
    values.translations.en.name = '';
    values.images[0]!.alt.fr = '';
    values.sortOrder = 'abc';
    expect(valuesToTaxonomyInput(values).errors).toEqual({
      'translations.en.name': 'required',
      'images.0.alt.fr': 'required',
      sortOrder: 'sortOrder',
    });
    values.images = [];
    expect(valuesToTaxonomyInput(values).errors).toMatchObject({ images: 'imageRequired' });
  });

  it('round-trips a saved item', () => {
    const input = valuesToTaxonomyInput(filled()).input!;
    const item: AdminTaxonomyItem = { ...input, id: 'roses', productCount: 2, updatedAt: '' };
    expect(valuesToTaxonomyInput(taxonomyToValues(item)).input).toEqual(input);
  });

  it('flags the tab of the language with errors, and maps alt errors for the uploader', () => {
    const errors = { 'translations.en.name': 'required', 'images.0.alt.fr': 'tooLong' } as const;
    expect(catalogLocaleHasErrors(errors, 'en')).toBe(true);
    expect(catalogLocaleHasErrors(errors, 'fr')).toBe(false);
    expect(uploaderAltErrors(errors, (key) => `!${key}`)).toEqual({ '0.fr': '!tooLong' });
  });
});

describe('add-on form', () => {
  it('reads the price in the shop currency and keeps it in minor units', () => {
    const values = emptyAddOnValues();
    values.translations.fr = { name: 'Vase', description: 'Un vase.' };
    values.translations.en = { name: 'Vase', description: 'A vase.' };
    values.images = [{ url: IMAGE, alt: { fr: 'Vase', en: 'Vase' } }];
    values.price = '45,50';
    const { input } = valuesToAddOnInput(values, 'MAD');
    expect(input).toMatchObject({ price: 4550, active: true, sortOrder: 0 });

    const addOn: AdminAddOn = {
      ...input!,
      id: 'vase',
      currency: 'MAD',
      productCount: 0,
      updatedAt: '',
    };
    expect(addOnToValues(addOn, 'fr').price).toBe('45,50');
    expect(addOnToValues(addOn, 'en').price).toBe('45.50');
  });

  it('says what is wrong with the price', () => {
    const values = emptyAddOnValues();
    expect(valuesToAddOnInput(values, 'MAD').errors).toMatchObject({ price: 'required' });
    values.price = 'cher';
    expect(valuesToAddOnInput(values, 'MAD').errors).toMatchObject({ price: 'price' });
    values.price = '0';
    expect(valuesToAddOnInput(values, 'MAD').errors).toMatchObject({ price: 'pricePositive' });
  });
});

describe('delivery rules form', () => {
  const settings: AdminDeliverySettings = {
    currency: 'MAD',
    rules: {
      fee: 3000,
      freeAbove: 50000,
      sameDayCutoff: '14:00',
      maxDaysAhead: 14,
      leadTimeMinutes: 90,
      closedDays: [],
    },
    slots: [],
  };

  it('shows amounts in MAD and saves them in minor units', () => {
    const values = deliveryToValues(settings, 'fr');
    expect(values).toMatchObject({ fee: '30', freeEnabled: true, freeAbove: '500' });
    values.fee = '35,5';
    values.closedDays = ['Su', 'Mo'];
    expect(valuesToDeliveryRules(values, 'MAD').input).toEqual({
      ...settings.rules,
      fee: 3550,
      closedDays: ['Mo', 'Su'],
    });
  });

  it('turns free delivery off, and reports bad values', () => {
    const values = deliveryToValues(settings, 'fr');
    values.freeEnabled = false;
    values.freeAbove = 'ignored';
    expect(valuesToDeliveryRules(values, 'MAD').input?.freeAbove).toBeNull();

    values.freeEnabled = true;
    values.freeAbove = '';
    values.fee = 'trente';
    values.maxDaysAhead = '1000';
    values.sameDayCutoff = '';
    values.closedDays = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
    expect(valuesToDeliveryRules(values, 'MAD').errors).toEqual({
      fee: 'amount',
      freeAbove: 'required',
      maxDaysAhead: 'days',
      sameDayCutoff: 'invalid',
      closedDays: 'allClosed',
    });
  });
});

describe('time slots', () => {
  it('checks the key, the times and their order', () => {
    expect(valuesToTimeSlot(emptySlotValues()).errors).toEqual({
      key: 'required',
      startTime: 'required',
      endTime: 'required',
    });
    expect(
      valuesToTimeSlot({ key: 'Le Soir', startTime: '18:00', endTime: '17:00', active: true })
        .errors,
    ).toEqual({ key: 'slotKey', endTime: 'endAfterStart' });
    expect(
      valuesToTimeSlot({ key: 'soir', startTime: '18:00', endTime: '20:00', active: false }).input,
    ).toEqual({ key: 'soir', startTime: '18:00', endTime: '20:00', active: false });
  });

  it('moves a slot one place, never out of the list', () => {
    expect(moveSlot(['a', 'b', 'c'], 'b', -1)).toEqual(['b', 'a', 'c']);
    expect(moveSlot(['a', 'b', 'c'], 'b', 1)).toEqual(['a', 'c', 'b']);
    expect(moveSlot(['a', 'b'], 'a', -1)).toEqual(['a', 'b']);
    expect(moveSlot(['a', 'b'], 'x', 1)).toEqual(['a', 'b']);
  });
});

describe('shop details form', () => {
  const settings = {
    shopName: 'Wildbloom',
    city: { fr: 'Tanger', en: 'Tangier' },
    streetAddress: '12 Boulevard Pasteur',
    postalCode: '90000',
    phone: '+212 6 00 00 00 00',
    whatsappNumber: '212600000000',
    email: 'bonjour@wildbloom.test',
    orderEmail: null,
    openingHours: [{ days: ['Mo' as const], opens: '09:00' as const, closes: '20:00' as const }],
  };

  it('edits the order email as text: empty means "use the contact email"', () => {
    const values = storeToValues(settings);
    expect(values.orderEmail).toBe('');
    expect(valuesToStoreSettings(values).input?.orderEmail).toBeNull();
    values.orderEmail = ' Commandes@Shop.TEST ';
    expect(valuesToStoreSettings(values).input?.orderEmail).toBe('commandes@shop.test');
    values.orderEmail = 'pas-un-email';
    expect(valuesToStoreSettings(values).errors).toEqual({ orderEmail: 'email' });
    expect(storeToValues({ ...settings, orderEmail: 'a@b.test' }).orderEmail).toBe('a@b.test');
  });

  it('accepts a WhatsApp number typed with + and spaces, and orders the days', () => {
    const values = storeToValues(settings);
    values.whatsappNumber = '+212 6 11 11 11 11';
    values.openingHours[0]!.days = ['Sa', 'Mo'];
    expect(valuesToStoreSettings(values).input).toMatchObject({
      whatsappNumber: '212611111111',
      openingHours: [{ days: ['Mo', 'Sa'], opens: '09:00', closes: '20:00' }],
    });
  });

  it('reports empty and backwards opening hours', () => {
    const values = storeToValues(settings);
    values.openingHours = [
      { days: [], opens: '', closes: '18:00' },
      { days: ['Su'], opens: '18:00', closes: '10:00' },
    ];
    expect(valuesToStoreSettings(values).errors).toEqual({
      'openingHours.0.days': 'required',
      'openingHours.0.opens': 'required',
      'openingHours.1.closes': 'closesAfterOpens',
    });
  });
});

describe('form errors', () => {
  it('keeps the first known message key per field', () => {
    const schema = z.object({ a: z.string().min(1, 'required').max(1, 'tooLong'), b: z.number() });
    const result = schema.safeParse({ a: '', b: 'x' });
    expect(toFieldErrors(result.error!)).toEqual({ a: 'required', b: 'invalid' });
  });

  it('explains the codes it knows; every *_NOT_FOUND reads the same', () => {
    expect(formErrorCode(new AdminApiError(409, 'LAST_OWNER', ''))).toBe('LAST_OWNER');
    expect(formErrorCode(new AdminApiError(404, 'CATEGORY_NOT_FOUND', ''))).toBe('NOT_FOUND');
    expect(formErrorCode(new AdminApiError(500, 'INTERNAL_ERROR', ''))).toBe('UNAVAILABLE');
    expect(formErrorCode(new TypeError('fetch failed'))).toBe('UNAVAILABLE');
  });
});

describe('customers list URL', () => {
  it('defaults to the latest order first and leaves defaults out of the URL', () => {
    const query = parseCustomerQuery({ q: 'amal', sort: 'bogus' });
    expect(query).toMatchObject({ q: 'amal', sort: 'lastOrderAt', dir: 'desc', page: 1 });
    expect(customersHref(query, {}).query).toEqual({ q: 'amal' });
  });

  it('sorts names A→Z first, numbers highest first, and flips on a second click', () => {
    const query = parseCustomerQuery({});
    expect(customerSortHref(query, 'name').query).toEqual({ sort: 'name', dir: 'asc' });
    expect(customerSortHref(query, 'orderCount').query).toEqual({ sort: 'orderCount' });
    expect(customerSortHref(query, 'lastOrderAt').query).toEqual({ dir: 'asc' });
  });
});
