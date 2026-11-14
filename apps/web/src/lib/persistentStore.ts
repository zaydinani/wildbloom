/**
 * Tiny external store persisted to localStorage, made for useSyncExternalStore.
 *
 * - The server (and the first client render, during hydration) sees `initial`,
 *   so server and client HTML always match: no hydration mismatch.
 * - Right after hydration React re-renders with the saved value.
 * - Changes in another tab are picked up through the `storage` event.
 * - Corrupt or outdated data is dropped by `parse` (return null to reset).
 */
export interface PersistentStore<T> {
  getSnapshot: () => T;
  getServerSnapshot: () => T;
  subscribe: (listener: () => void) => () => void;
  setState: (update: (current: T) => T) => void;
}

export function createPersistentStore<T>({
  key,
  initial,
  parse,
}: {
  /** localStorage key. Bump a version suffix (e.g. "cart:v2") when the shape changes. */
  key: string;
  initial: T;
  /** Validates stored JSON; returns null when it is unusable. */
  parse: (value: unknown) => T | null;
}): PersistentStore<T> {
  let state = initial;
  let loaded = false;
  const listeners = new Set<() => void>();

  const emit = () => listeners.forEach((listener) => listener());

  const read = (raw: string | null): T => {
    if (!raw) return initial;
    try {
      return parse(JSON.parse(raw)) ?? initial;
    } catch {
      return initial;
    }
  };

  const load = () => {
    if (loaded || typeof window === 'undefined') return;
    loaded = true;
    try {
      state = read(window.localStorage.getItem(key));
    } catch {
      // Storage unavailable (private mode, blocked cookies): keep in-memory state.
    }
    window.addEventListener('storage', (event) => {
      if (event.key !== key) return;
      state = read(event.newValue);
      emit();
    });
  };

  return {
    getSnapshot: () => {
      load();
      return state;
    },
    getServerSnapshot: () => initial,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    setState: (update) => {
      load();
      state = update(state);
      try {
        window.localStorage.setItem(key, JSON.stringify(state));
      } catch {
        // Quota exceeded or storage blocked: the change still applies for this visit.
      }
      emit();
    },
  };
}
