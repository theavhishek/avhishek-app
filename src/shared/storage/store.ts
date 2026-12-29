import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';

import { kvGet, kvRemove, kvSet } from './kv';
import type { ReadingScale, ThemeMode } from '../theme/tokens';

/**
 * Strictly non-sensitive user preferences, bookmarks, and selected card names.
 * NEVER store full card numbers (PAN), CVV, expiry, OTP, PIN, or banking passwords.
 */
export interface SelectedUserCard {
  id: string;
  bank: string;
  card: string;
  addedAt: string;
}

export interface ReadingProgressItem {
  kind: 'review' | 'update' | 'recap';
  slug: string;
  title: string;
  subtitle: string;
  progress: number; // 0..1
  openedAt: string;
}

export interface NotificationPrefs {
  enabled: boolean;
  breaking: boolean;
  devaluations: boolean;
  launches: boolean;
  dailyDeals: boolean;
  myBankAlerts: boolean;
  myCardAlerts: boolean;
  expiringOffers: boolean;
  deadlines: boolean;
}

interface PreferencesState {
  hasHydrated: boolean;
  themeMode: ThemeMode;
  readingScale: ReadingScale;
  onboardingDismissed: boolean;
  myCards: SelectedUserCard[];
  savedReviews: string[];
  savedUpdates: string[];
  savedOffers: string[];
  savedTools: string[];
  savedBanks: string[];
  recentSearches: string[];
  continueReading: ReadingProgressItem[];
  notificationPrefs: NotificationPrefs;
  readAlertIds: string[];

  setHasHydrated: (v: boolean) => void;
  setThemeMode: (mode: ThemeMode) => void;
  setReadingScale: (scale: ReadingScale) => void;
  dismissOnboarding: () => void;
  toggleMyCard: (card: Omit<SelectedUserCard, 'addedAt'>) => void;
  removeMyCard: (id: string) => void;
  toggleSavedReview: (slug: string) => void;
  toggleSavedUpdate: (slug: string) => void;
  toggleSavedOffer: (id: string) => void;
  toggleSavedTool: (id: string) => void;
  toggleSavedBank: (bank: string) => void;
  addRecentSearch: (query: string) => void;
  clearRecentSearches: () => void;
  recordReading: (item: Omit<ReadingProgressItem, 'openedAt'>) => void;
  updateNotificationPref: <K extends keyof NotificationPrefs>(
    key: K,
    val: NotificationPrefs[K],
  ) => void;
  markAlertRead: (id: string) => void;
  markAllAlertsRead: (ids: string[]) => void;
}

const sqliteStateStorage: StateStorage = {
  getItem: (name) => kvGet(name),
  setItem: (name, value) => kvSet(name, value),
  removeItem: (name) => kvRemove(name),
};

function toggleList(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter((x) => x !== id) : [id, ...list];
}

export const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set) => ({
      hasHydrated: false,
      themeMode: 'system',
      readingScale: 'default',
      onboardingDismissed: false,
      myCards: [],
      savedReviews: [],
      savedUpdates: [],
      savedOffers: [],
      savedTools: ['pay-bill', 'upi-id', 'loan-emi'],
      savedBanks: [],
      recentSearches: [],
      continueReading: [],
      notificationPrefs: {
        enabled: false,
        breaking: true,
        devaluations: true,
        launches: false,
        dailyDeals: false,
        myBankAlerts: true,
        myCardAlerts: true,
        expiringOffers: true,
        deadlines: true,
      },
      readAlertIds: [],

      setHasHydrated: (v) => set({ hasHydrated: v }),
      setThemeMode: (themeMode) => set({ themeMode }),
      setReadingScale: (readingScale) => set({ readingScale }),
      dismissOnboarding: () => set({ onboardingDismissed: true }),

      toggleMyCard: (card) =>
        set((s) => {
          const exists = s.myCards.some((c) => c.id === card.id);
          return {
            myCards: exists
              ? s.myCards.filter((c) => c.id !== card.id)
              : [{ ...card, addedAt: new Date().toISOString() }, ...s.myCards],
          };
        }),

      removeMyCard: (id) => set((s) => ({ myCards: s.myCards.filter((c) => c.id !== id) })),

      toggleSavedReview: (slug) => set((s) => ({ savedReviews: toggleList(s.savedReviews, slug) })),
      toggleSavedUpdate: (slug) => set((s) => ({ savedUpdates: toggleList(s.savedUpdates, slug) })),
      toggleSavedOffer: (id) => set((s) => ({ savedOffers: toggleList(s.savedOffers, id) })),
      toggleSavedTool: (id) => set((s) => ({ savedTools: toggleList(s.savedTools, id) })),
      toggleSavedBank: (bank) => set((s) => ({ savedBanks: toggleList(s.savedBanks, bank) })),

      addRecentSearch: (query) =>
        set((s) => {
          const q = query.trim();
          if (q.length < 2) return s;
          return {
            recentSearches: [
              q,
              ...s.recentSearches.filter((x) => x.toLowerCase() !== q.toLowerCase()),
            ].slice(0, 10),
          };
        }),
      clearRecentSearches: () => set({ recentSearches: [] }),

      recordReading: (item) =>
        set((s) => {
          const entry: ReadingProgressItem = { ...item, openedAt: new Date().toISOString() };
          const rest = s.continueReading.filter(
            (r) => !(r.kind === item.kind && r.slug === item.slug),
          );
          return { continueReading: [entry, ...rest].slice(0, 8) };
        }),

      updateNotificationPref: (key, val) =>
        set((s) => ({
          notificationPrefs: { ...s.notificationPrefs, [key]: val },
        })),

      markAlertRead: (id) =>
        set((s) => ({
          readAlertIds: s.readAlertIds.includes(id)
            ? s.readAlertIds
            : [id, ...s.readAlertIds].slice(0, 100),
        })),
      markAllAlertsRead: (ids) =>
        set((s) => ({
          readAlertIds: Array.from(new Set([...ids, ...s.readAlertIds])).slice(0, 150),
        })),
    }),
    {
      name: 'avhishek-prefs-v1',
      storage: createJSONStorage(() => sqliteStateStorage),
      partialize: (s) => ({
        themeMode: s.themeMode,
        readingScale: s.readingScale,
        onboardingDismissed: s.onboardingDismissed,
        myCards: s.myCards,
        savedReviews: s.savedReviews,
        savedUpdates: s.savedUpdates,
        savedOffers: s.savedOffers,
        savedTools: s.savedTools,
        savedBanks: s.savedBanks,
        recentSearches: s.recentSearches,
        continueReading: s.continueReading,
        notificationPrefs: s.notificationPrefs,
        readAlertIds: s.readAlertIds,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    },
  ),
);
