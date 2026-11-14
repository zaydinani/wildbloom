import { ImageResponse } from 'next/og';
import type { NextRequest } from 'next/server';
import { getSiteConfig } from '@/lib/data';
import { defaultLocale, locales, type Locale } from '@/i18n/locales';

/*
 * GET /api/og?title=…&locale=fr — 1200×630 social sharing card with the page title.
 * CSS variables don't exist here, so the colours mirror tokens.css: keep them in sync when rebranding.
 */
const colors = {
  background: '#fdfaf6',
  ink: '#2a2421',
  muted: '#786c66',
  primary: '#ac5266',
  primarySoft: '#fbefef',
  accent: '#b58b4c',
};

let displayFont: Promise<ArrayBuffer | null> | undefined;

/** Loads the display font as TTF from Google Fonts (falls back to the default font offline). */
function loadDisplayFont() {
  displayFont ??= fetch('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500')
    .then((response) => response.text())
    .then((css) => {
      const url = css.match(/src: url\((.+?)\) format\('(?:truetype|opentype)'\)/)?.[1];
      return url ? fetch(url).then((response) => response.arrayBuffer()) : null;
    })
    .catch(() => null);
  return displayFont;
}

const taglines: Record<Locale, (city: string) => string> = {
  fr: (city) => `Fleuriste à ${city} · Livraison le jour même`,
  en: (city) => `Florist in ${city} · Same-day delivery`,
};

export async function GET(request: NextRequest) {
  const siteConfig = await getSiteConfig();
  const params = request.nextUrl.searchParams;
  const locale = (locales as readonly string[]).includes(params.get('locale') ?? '')
    ? (params.get('locale') as Locale)
    : defaultLocale;
  const title = (params.get('title') ?? siteConfig.name).slice(0, 90);
  const font = await loadDisplayFont();

  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '72px 80px',
        background: `radial-gradient(circle at 85% 15%, ${colors.primarySoft}, ${colors.background} 55%)`,
        color: colors.ink,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
        <svg width="64" height="64" viewBox="0 0 32 32">
          {[0, 72, 144, 216, 288].map((angle) => (
            <ellipse
              key={angle}
              cx="16"
              cy="9"
              rx="4.6"
              ry="7"
              fill={colors.primarySoft}
              stroke={colors.primary}
              strokeWidth="1.2"
              transform={`rotate(${angle} 16 16)`}
            />
          ))}
          <circle cx="16" cy="16" r="3.4" fill={colors.accent} />
        </svg>
        <span style={{ fontSize: 44, fontFamily: font ? 'Display' : undefined }}>
          {siteConfig.logo.text}
        </span>
      </div>
      <div
        style={{
          display: 'flex',
          fontSize: title.length > 40 ? 76 : 96,
          lineHeight: 1.05,
          fontFamily: font ? 'Display' : undefined,
          maxWidth: 1000,
        }}
      >
        {title}
      </div>
      <div style={{ display: 'flex', fontSize: 30, color: colors.muted }}>
        {taglines[locale](siteConfig.location.city[locale])}
      </div>
    </div>,
    {
      width: 1200,
      height: 630,
      fonts: font ? [{ name: 'Display', data: font, weight: 500, style: 'normal' }] : undefined,
      headers: { 'Cache-Control': 'public, max-age=86400, immutable' },
    },
  );
}
