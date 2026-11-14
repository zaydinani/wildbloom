import type messages from '../messages/fr.json';
import type { routing } from './routing';

// Type-safe locales and translation keys across the app.
declare module 'next-intl' {
  interface AppConfig {
    Locale: (typeof routing.locales)[number];
    Messages: typeof messages;
  }
}
