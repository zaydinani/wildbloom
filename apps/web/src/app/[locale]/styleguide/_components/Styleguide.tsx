'use client';

import Image from 'next/image';
import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import {
  Accordion,
  Badge,
  Button,
  buttonStyles,
  Card,
  Checkbox,
  Drawer,
  Icon,
  IconButton,
  icons,
  Input,
  Modal,
  RadioGroup,
  Select,
  Skeleton,
  Spinner,
  Textarea,
  useToast,
  type ButtonVariant,
  type IconName,
} from '@/components/ui';
import { useSiteConfig } from '@/lib/siteConfig/SiteConfigProvider';
import { Link } from '@/i18n/navigation';
import type { AddOn, Product } from '@/lib/data/types';
import { formatTimeOfDay } from '@/lib/format/time';
import { CommerceShowcase } from './CommerceShowcase';
import { NavigationShowcase } from './NavigationShowcase';
import styles from './Styleguide.module.scss';
import { Row, Section } from './StyleguideSection';

const colorTokens = [
  'bg',
  'surface',
  'surface-muted',
  'surface-sunken',
  'text',
  'text-muted',
  'border',
  'primary',
  'primary-hover',
  'primary-soft',
  'secondary',
  'secondary-soft',
  'accent',
  'success',
  'warning',
  'danger',
  'info',
  'whatsapp',
];

const buttonVariants: ButtonVariant[] = ['primary', 'secondary', 'outline', 'ghost', 'link'];

const demoImage =
  'https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=800&q=80';

export type StyleguideProps = {
  /** Sample catalogue data for the commerce examples. */
  products: Product[];
  addOns: AddOn[];
};

/** Renders every ui/ and commerce/ component with its variants and states. */
export function Styleguide({ products, addOns }: StyleguideProps) {
  const siteConfig = useSiteConfig();
  const t = useTranslations('styleguide');
  const tc = useTranslations('common');
  const locale = useLocale();
  const { toast } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [size, setSize] = useState('deluxe');

  const slotOptions = siteConfig.delivery.timeSlots.map((slot) => ({
    value: slot.id,
    label: `${formatTimeOfDay(slot.start, locale)} – ${formatTimeOfDay(slot.end, locale)}`,
  }));

  const sections = [
    'colors',
    'typography',
    'buttons',
    'forms',
    'badges',
    'cards',
    'feedback',
    'overlays',
    'navigation',
    'accordion',
    'commerce',
    'icons',
  ] as const;

  return (
    <div className={styles.styleguidePage}>
      <header className={styles.styleguideIntro}>
        <h1 className={styles.styleguidePageTitle}>{t('title')}</h1>
        <p className={styles.styleguideLead}>{t('intro')}</p>
        <nav className={styles.styleguideToc} aria-label={t('title')}>
          {sections.map((key) => (
            <a key={key} href={`#${key}`} className={styles.styleguideTocLink}>
              {t(`sections.${key}`)}
            </a>
          ))}
        </nav>
      </header>

      <Section id="colors" title={t('sections.colors')}>
        <ul className={styles.styleguideSwatches}>
          {colorTokens.map((token) => (
            <li key={token} className={styles.styleguideSwatch}>
              <span
                className={styles.styleguideSwatchColor}
                style={{ backgroundColor: `var(--color-${token})` }}
              />
              <code className={styles.styleguideSwatchName}>--color-{token}</code>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="typography" title={t('sections.typography')}>
        <div className={styles.styleguideTypeStack}>
          <p className={styles.styleguideTypeDisplay}>{t('sample.headingDisplay')}</p>
          <p className={styles.styleguideTypeH2}>{t('sample.headingSection')}</p>
          <p className={styles.styleguideTypeH3}>{t('sample.headingCard')}</p>
          <p className={styles.styleguideTypeBody}>{t('sample.body')}</p>
          <p className={styles.styleguideTypeSmall}>{t('sample.small')}</p>
        </div>
      </Section>

      <Section id="buttons" title={t('sections.buttons')}>
        <Row label={t('labels.variants')}>
          {buttonVariants.map((variant) => (
            <Button key={variant} variant={variant}>
              {t('sample.addToCart')}
            </Button>
          ))}
        </Row>
        <Row label={t('labels.sizes')}>
          <Button size="sm">{t('sample.orderNow')}</Button>
          <Button size="md">{t('sample.orderNow')}</Button>
          <Button size="lg">{t('sample.orderNow')}</Button>
        </Row>
        <Row label={t('labels.withIcons')}>
          <Button iconStart="bag">{t('sample.addToCart')}</Button>
          <Button variant="outline" iconEnd="arrowEnd">
            {t('sample.learnMore')}
          </Button>
          <Button variant="ghost" iconStart="arrowStart">
            {t('sample.continueShopping')}
          </Button>
        </Row>
        <Row label={t('labels.states')}>
          <Button disabled>{t('labels.disabled')}</Button>
          <Button loading>{t('labels.loading')}</Button>
          <Button variant="outline" disabled>
            {t('labels.disabled')}
          </Button>
        </Row>
        <Row label={t('labels.fullWidth')}>
          <Button fullWidth size="lg" iconStart="bag">
            {t('sample.addToCart')}
          </Button>
        </Row>
        <Row label={t('labels.iconOnly')}>
          <IconButton icon="heart" label={t('sample.addToWishlist')} />
          <IconButton icon="heart" label={t('sample.addToWishlist')} variant="outline" />
          <IconButton icon="heartFilled" label={t('sample.addToWishlist')} variant="solid" />
          <IconButton icon="trash" label={t('sample.remove')} size="sm" />
          <IconButton icon="bag" label={t('sample.addToCart')} size="lg" variant="outline" />
          <IconButton icon="close" label={tc('close')} disabled />
        </Row>
        <Row label={t('labels.asLink')}>
          <Link href="/shop" className={buttonStyles({ variant: 'secondary' })}>
            {t('sample.viewShop')}
          </Link>
        </Row>
      </Section>

      <Section id="forms" title={t('sections.forms')}>
        <div className={styles.styleguideFormGrid}>
          <Input label={t('sample.nameLabel')} placeholder={t('sample.namePlaceholder')} required />
          <Input
            type="email"
            label={t('sample.emailLabel')}
            hint={t('sample.emailHint')}
            iconStart="mail"
          />
          <Input
            type="tel"
            label={t('sample.phoneLabel')}
            defaultValue="06 12"
            error={t('sample.phoneError')}
            iconStart="phone"
          />
          <Input label={t('labels.disabled')} disabled defaultValue={siteConfig.name} />
          <Select
            label={t('sample.slotLabel')}
            placeholder={t('sample.slotPlaceholder')}
            options={slotOptions}
            defaultValue=""
            required
          />
          <Select label={t('labels.sizes')} size="sm" options={slotOptions} />
          <Textarea
            className={styles.styleguideFormWide}
            label={t('sample.messageLabel')}
            placeholder={t('sample.messagePlaceholder')}
            hint={t('sample.messageHint')}
            maxLength={200}
            showCount
          />
          <div className={styles.styleguideFormStack}>
            <Checkbox label={t('sample.termsLabel')} required />
            <Checkbox label={t('sample.newsletterLabel')} defaultChecked />
            <Checkbox label={t('labels.disabled')} disabled />
          </div>
          <RadioGroup
            legend={t('sample.slotLegend')}
            defaultValue="morning"
            options={[
              { value: 'morning', label: t('sample.slotMorning') },
              { value: 'afternoon', label: t('sample.slotAfternoon') },
              { value: 'evening', label: t('sample.slotEvening'), disabled: true },
            ]}
          />
          <RadioGroup
            className={styles.styleguideFormWide}
            legend={t('sample.sizeLegend')}
            variant="card"
            orientation="horizontal"
            value={size}
            onValueChange={setSize}
            options={[
              { value: 'classic', label: t('sample.sizeClassic'), description: '350 MAD' },
              { value: 'deluxe', label: t('sample.sizeDeluxe'), description: '450 MAD' },
              { value: 'grand', label: t('sample.sizeGrand'), description: '600 MAD' },
            ]}
          />
        </div>
      </Section>

      <Section id="badges" title={t('sections.badges')}>
        <Row label={t('labels.variants')}>
          <Badge variant="primary">{t('sample.badgeNew')}</Badge>
          <Badge variant="secondary" iconStart="star">
            {t('sample.badgeBestseller')}
          </Badge>
          <Badge variant="success">{t('sample.badgeInStock')}</Badge>
          <Badge variant="warning">{t('sample.badgeLowStock')}</Badge>
          <Badge variant="danger">{t('sample.badgeSoldOut')}</Badge>
          <Badge variant="info" iconStart="truck">
            {t('sample.badgeInfo')}
          </Badge>
          <Badge>{t('sample.badgeSale')}</Badge>
        </Row>
        <Row label={t('labels.solid')}>
          <Badge variant="primary" tone="solid">
            {t('sample.badgeNew')}
          </Badge>
          <Badge variant="secondary" tone="solid">
            {t('sample.badgeBestseller')}
          </Badge>
          <Badge variant="danger" tone="solid">
            {t('sample.badgeSale')}
          </Badge>
          <Badge variant="neutral" tone="solid" size="sm">
            {t('sample.badgeSoldOut')}
          </Badge>
        </Row>
      </Section>

      <Section id="cards" title={t('sections.cards')}>
        <div className={styles.styleguideCardGrid}>
          <Card variant="outlined">
            <h3 className={styles.styleguideCardTitle}>{t('sample.cardOutlined')}</h3>
            <p className={styles.styleguideCardText}>{t('sample.cardText')}</p>
          </Card>
          <Card variant="elevated">
            <h3 className={styles.styleguideCardTitle}>{t('sample.cardElevated')}</h3>
            <p className={styles.styleguideCardText}>{t('sample.cardText')}</p>
          </Card>
          <Card variant="flat">
            <h3 className={styles.styleguideCardTitle}>{t('sample.cardFlat')}</h3>
            <p className={styles.styleguideCardText}>{t('sample.cardText')}</p>
          </Card>
          <Card as="article" variant="outlined" padding="none" interactive>
            <div className={styles.styleguideCardMedia}>
              <Image
                src={demoImage}
                alt={t('sample.imageAlt')}
                fill
                sizes="(min-width: 960px) 25vw, (min-width: 640px) 50vw, 100vw"
              />
            </div>
            <div className={styles.styleguideCardBody}>
              <h3 className={styles.styleguideCardTitle}>
                <Link href="/shop" className={styles.styleguideCardLink}>
                  {t('sample.headingCard')}
                </Link>
              </h3>
              <p className={styles.styleguideCardText}>{t('sample.cardInteractive')}</p>
            </div>
          </Card>
        </div>
      </Section>

      <Section id="feedback" title={t('sections.feedback')}>
        <Row label="Toast">
          <Button
            variant="outline"
            onClick={() =>
              toast({
                variant: 'success',
                title: t('sample.toastSuccessTitle'),
                description: t('sample.toastSuccessBody'),
                action: { label: t('sample.viewShop'), onClick: () => undefined },
              })
            }
          >
            {t('sample.toastSuccess')}
          </Button>
          <Button
            variant="outline"
            onClick={() =>
              toast({
                variant: 'error',
                title: t('sample.toastErrorTitle'),
                description: t('sample.toastErrorBody'),
              })
            }
          >
            {t('sample.toastError')}
          </Button>
          <Button
            variant="outline"
            onClick={() => toast({ variant: 'info', title: t('sample.toastInfoTitle') })}
          >
            {t('sample.toastInfo')}
          </Button>
        </Row>
        <Row label="Spinner">
          <Spinner size="sm" />
          <Spinner size="md" label={tc('loading')} />
          <Spinner size="lg" />
        </Row>
        <Row label="Skeleton">
          <div className={styles.styleguideSkeletonDemo}>
            <Skeleton variant="rect" height="10rem" />
            <div className={styles.styleguideSkeletonRow}>
              <Skeleton variant="circle" width="2.5rem" />
              <Skeleton lines={3} />
            </div>
          </div>
        </Row>
      </Section>

      <Section id="overlays" title={t('sections.overlays')}>
        <Row>
          <Button variant="outline" iconStart="gift" onClick={() => setModalOpen(true)}>
            {t('sample.openModal')}
          </Button>
          <Button variant="outline" iconStart="bag" onClick={() => setDrawerOpen(true)}>
            {t('sample.openDrawer')}
          </Button>
        </Row>
        <Modal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          title={t('sample.modalTitle')}
          description={t('sample.modalBody')}
          closeLabel={tc('close')}
          footer={
            <>
              <Button variant="ghost" onClick={() => setModalOpen(false)}>
                {t('sample.cancel')}
              </Button>
              <Button onClick={() => setModalOpen(false)}>{t('sample.confirm')}</Button>
            </>
          }
        >
          <Textarea
            label={t('sample.messageLabel')}
            placeholder={t('sample.messagePlaceholder')}
            maxLength={200}
            showCount
          />
        </Modal>
        <Drawer
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          title={t('sample.drawerTitle')}
          closeLabel={tc('close')}
          footer={
            <Button fullWidth size="lg" onClick={() => setDrawerOpen(false)}>
              {t('sample.orderNow')}
            </Button>
          }
        >
          <p className={styles.styleguideCardText}>{t('sample.drawerBody')}</p>
        </Drawer>
      </Section>

      <NavigationShowcase />

      <Section id="accordion" title={t('sections.accordion')}>
        <Accordion
          type="single"
          defaultOpen={['faq1']}
          items={[1, 2, 3].map((n) => ({
            id: `faq${n}`,
            title: t(`sample.faq${n as 1 | 2 | 3}Q`),
            content: <p>{t(`sample.faq${n as 1 | 2 | 3}A`)}</p>,
          }))}
        />
      </Section>

      <CommerceShowcase products={products} addOns={addOns} />

      <Section id="icons" title={t('sections.icons')}>
        <ul className={styles.styleguideIconGrid}>
          {(Object.keys(icons) as IconName[]).map((name) => (
            <li key={name} className={styles.styleguideIconCell}>
              <Icon name={name} size="lg" />
              <code>{name}</code>
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}
