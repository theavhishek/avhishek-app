import * as SQLite from 'expo-sqlite';
import { Platform } from 'react-native';

/**
 * Persistent key-value storage backed by expo-sqlite on Android/iOS
 * (no deprecated AsyncStorage). Falls back to window.localStorage on web previews.
 */
let db: SQLite.SQLiteDatabase | null = null;

function getDb(): SQLite.SQLiteDatabase | null {
  if (Platform.OS === 'web') return null;
  if (!db) {
    db = SQLite.openDatabaseSync('avhishek-app.db');
    db.execSync(
      'CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL, updated_at INTEGER NOT NULL);',
    );
  }
  return db;
}

export function kvGet(key: string): string | null {
  try {
    if (Platform.OS === 'web') {
      return typeof globalThis.localStorage !== 'undefined'
        ? globalThis.localStorage.getItem(key)
        : null;
    }
    const database = getDb();
    if (!database) return null;
    const row = database.getFirstSync<{ value: string }>('SELECT value FROM kv WHERE key = ?', [
      key,
    ]);
    return row?.value ?? null;
  } catch {
    return null;
  }
}

export function kvSet(key: string, value: string): void {
  try {
    if (Platform.OS === 'web') {
      if (typeof globalThis.localStorage !== 'undefined') {
        globalThis.localStorage.setItem(key, value);
      }
      return;
    }
    const database = getDb();
    if (!database) return;
    database.runSync(
      'INSERT INTO kv (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at',
      [key, value, Date.now()],
    );
  } catch {
    // Non-fatal persistence failure; keep in-memory state responsive.
  }
}

export function kvRemove(key: string): void {
  try {
    if (Platform.OS === 'web') {
      if (typeof globalThis.localStorage !== 'undefined') {
        globalThis.localStorage.removeItem(key);
      }
      return;
    }
    const database = getDb();
    if (!database) return;
    database.runSync('DELETE FROM kv WHERE key = ?', [key]);
  } catch {
    // Ignore cleanup errors.
  }
}

export function kvClearByPrefix(prefix: string): void {
  try {
    if (Platform.OS === 'web') {
      if (typeof globalThis.localStorage === 'undefined') return;
      const toRemove: string[] = [];
      for (let i = 0; i < globalThis.localStorage.length; i++) {
        const k = globalThis.localStorage.key(i);
        if (k?.startsWith(prefix)) toRemove.push(k);
      }
      for (const k of toRemove) globalThis.localStorage.removeItem(k);
      return;
    }
    const database = getDb();
    if (!database) return;
    database.runSync('DELETE FROM kv WHERE key LIKE ?', [`${prefix}%`]);
  } catch {
    // Ignore.
  }
}
