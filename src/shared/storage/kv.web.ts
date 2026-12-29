/**
 * Web preview implementation of persistent key-value storage using localStorage.
 * Keeps expo-sqlite (and its wa-sqlite.wasm worker) out of web bundles; native
 * Android/iOS builds resolve `kv.ts` backed by expo-sqlite.
 */

export function kvGet(key: string): string | null {
  try {
    return typeof globalThis.localStorage !== 'undefined'
      ? globalThis.localStorage.getItem(key)
      : null;
  } catch {
    return null;
  }
}

export function kvSet(key: string, value: string): void {
  try {
    if (typeof globalThis.localStorage !== 'undefined') {
      globalThis.localStorage.setItem(key, value);
    }
  } catch {
    // Non-fatal persistence failure; keep in-memory state responsive.
  }
}

export function kvRemove(key: string): void {
  try {
    if (typeof globalThis.localStorage !== 'undefined') {
      globalThis.localStorage.removeItem(key);
    }
  } catch {
    // Ignore cleanup errors.
  }
}

export function kvClearByPrefix(prefix: string): void {
  try {
    if (typeof globalThis.localStorage === 'undefined') return;
    const toRemove: string[] = [];
    for (let i = 0; i < globalThis.localStorage.length; i++) {
      const k = globalThis.localStorage.key(i);
      if (k?.startsWith(prefix)) toRemove.push(k);
    }
    for (const k of toRemove) globalThis.localStorage.removeItem(k);
  } catch {
    // Ignore.
  }
}
