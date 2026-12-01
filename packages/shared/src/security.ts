/**
 * True for a secret no one should run production with: a placeholder from the
 * .env.example files, or a value with too little variety to be random. Used by
 * the API and the storefront at startup.
 */
export function isWeakSecret(value: string): boolean {
  const lower = value.toLowerCase();
  const placeholder = ['replace-with', 'change-me', 'changeme', 'your-secret', 'example'].some(
    (word) => lower.includes(word),
  );
  return placeholder || new Set(value).size < 12;
}
