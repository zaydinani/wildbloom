import { Cormorant_Garamond, Manrope } from 'next/font/google';

/**
 * Brand fonts. To change them, swap the imports here — tokens.css reads
 * the CSS variables, so no component needs to change.
 */
export const displayFont = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  style: ['normal', 'italic'],
  variable: '--font-display-family',
  display: 'swap',
});

export const bodyFont = Manrope({
  subsets: ['latin'],
  variable: '--font-body-family',
  display: 'swap',
});

export const fontVariables = `${displayFont.variable} ${bodyFont.variable}`;
