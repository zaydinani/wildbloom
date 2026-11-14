'use client';

import { useId } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Icon, RadioGroup } from '@/components/ui';
import { useSiteConfig } from '@/lib/siteConfig/SiteConfigProvider';
import { intlLocale } from '@/i18n/locales';
import { formatTimeOfDay } from '@/lib/format/time';
import clsx from 'clsx';
import {
  formatDayParts,
  formatDeliveryDate,
  getDeliveryDays,
  getSlotsFor,
  isSameDayOpen,
  type ShopClock,
} from '@/lib/delivery/schedule';
import styles from './DeliverySchedulePicker.module.scss';

export type DeliverySchedulePickerProps = {
  clock: ShopClock;
  date: string;
  slotId: string;
  onDateChange: (date: string) => void;
  onSlotChange: (slotId: string) => void;
  dateError?: string;
  slotError?: string;
};

/** Delivery day chips (today → maxDaysAhead) and the time slots of the chosen day. */
export function DeliverySchedulePicker({
  clock,
  date,
  slotId,
  onDateChange,
  onSlotChange,
  dateError,
  slotError,
}: DeliverySchedulePickerProps) {
  const siteConfig = useSiteConfig();
  const locale = useLocale();
  const t = useTranslations('checkout.schedule');
  const groupName = useId();
  const days = getDeliveryDays(clock, siteConfig.delivery);
  const slots = date ? getSlotsFor(date, clock, siteConfig.delivery) : [];
  const cutoff = formatTimeOfDay(siteConfig.delivery.sameDayCutoff, locale);

  return (
    <div className={styles.deliverySchedulePicker}>
      <fieldset
        className={styles.deliverySchedulePickerFieldset}
        aria-describedby={`${groupName}-hint`}
      >
        <legend className={styles.deliverySchedulePickerLegend}>
          {t('dateLegend')}
          <span className={styles.deliverySchedulePickerRequired} aria-hidden="true">
            *
          </span>
        </legend>
        <p id={`${groupName}-hint`} className={styles.deliverySchedulePickerHint}>
          <Icon name="clock" size="sm" />
          {isSameDayOpen(clock, siteConfig.delivery)
            ? t('sameDayOpen', { cutoff })
            : t('sameDayClosed', { cutoff })}
        </p>
        <ul className={styles.deliverySchedulePickerDays}>
          {days.map((day, index) => {
            const { weekday, dayMonth } = formatDayParts(day.date, intlLocale[locale]);
            const label = index === 0 ? t('today') : index === 1 ? t('tomorrow') : weekday;
            return (
              <li key={day.date}>
                <label
                  className={clsx(
                    styles.deliverySchedulePickerDay,
                    date === day.date && styles.deliverySchedulePickerDayIsChecked,
                    !day.available && styles.deliverySchedulePickerDayIsDisabled,
                  )}
                >
                  <input
                    type="radio"
                    name={groupName}
                    value={day.date}
                    checked={date === day.date}
                    disabled={!day.available}
                    onChange={() => onDateChange(day.date)}
                    className={styles.deliverySchedulePickerDayInput}
                    aria-label={formatDeliveryDate(day.date, intlLocale[locale])}
                  />
                  <span className={styles.deliverySchedulePickerDayName}>{label}</span>
                  <span className={styles.deliverySchedulePickerDayNumber}>{dayMonth}</span>
                </label>
              </li>
            );
          })}
        </ul>
        {dateError && <p className={styles.deliverySchedulePickerError}>{dateError}</p>}
      </fieldset>

      {date && (
        <RadioGroup
          legend={t('slotLegend', { date: formatDeliveryDate(date, intlLocale[locale]) })}
          required
          variant="card"
          orientation="horizontal"
          value={slotId}
          onValueChange={onSlotChange}
          error={slotError}
          options={slots.map((slot) => ({
            value: slot.id,
            label: `${formatTimeOfDay(slot.start, locale)} – ${formatTimeOfDay(slot.end, locale)}`,
            description: slot.available ? undefined : t('slotPassed'),
            disabled: !slot.available,
          }))}
        />
      )}
    </div>
  );
}
