import { create } from 'zustand';
import { Episode, WatchProgress, UserPreferences } from '@/types';

interface AppState {
  favorites: string[];
  watchHistory: WatchProgress[];
  preferences: UserPreferences;
  continueWatching: WatchProgress[];
  addToFavorites: (episodeId: string) => void;
  removeFromFavorites: (episodeId: string) => void;
  isFavorite: (episodeId: string) => boolean;
  updateWatchProgress: (episodeId: string, progress: number, duration: number) => void;
  getWatchProgress: (episodeId: string) => WatchProgress | undefined;
  clearWatchHistory: () => void;
  toggleNotifications: (enabled: boolean) => void;
  loadFromStorage: () => void;
}

const STORAGE_KEY = 'episode-hub-storage';

export const useAppStore = create<AppState>((set, get) => ({
  favorites: [],
  watchHistory: [],
  preferences: {
    notificationsEnabled: true,
    darkMode: true,
  },
  continueWatching: [],

  addToFavorites: (episodeId: string) => {
    set((state) => {
      const newFavorites = [...state.favorites, episodeId];
      get().saveToStorage({ ...state, favorites: newFavorites });
      return { favorites: newFavorites };
    });
  },

  removeFromFavorites: (episodeId: string) => {
    set((state) => {
      const newFavorites = state.favorites.filter((id) => id !== episodeId);
      get().saveToStorage({ ...state, favorites: newFavorites });
      return { favorites: newFavorites };
    });
  },

  isFavorite: (episodeId: string) => {
    return get().favorites.includes(episodeId);
  },

  updateWatchProgress: (episodeId: string, progress: number, duration: number) => {
    set((state) => {
      const existingIndex = state.watchHistory.findIndex(
        (h) => h.episodeId === episodeId
      );
      const newProgress: WatchProgress = {
        episodeId,
        progress,
        lastWatchedAt: new Date().toISOString(),
        completed: progress >= duration * 0.95,
      };

      let newHistory: WatchProgress[];
      if (existingIndex >= 0) {
        newHistory = [...state.watchHistory];
        newHistory[existingIndex] = newProgress;
      } else {
        newHistory = [newProgress, ...state.watchHistory];
      }

      const continueWatching = newHistory
        .filter((h) => !h.completed)
        .sort(
          (a, b) =>
            new Date(b.lastWatchedAt).getTime() -
            new Date(a.lastWatchedAt).getTime()
        );

      get().saveToStorage({
        ...state,
        watchHistory: newHistory,
        continueWatching,
      });

      return { watchHistory: newHistory, continueWatching };
    });
  },

  getWatchProgress: (episodeId: string) => {
    return get().watchHistory.find((h) => h.episodeId === episodeId);
  },

  clearWatchHistory: () => {
    set((state) => {
      get().saveToStorage({
        ...state,
        watchHistory: [],
        continueWatching: [],
      });
      return { watchHistory: [], continueWatching: [] };
    });
  },

  toggleNotifications: (enabled: boolean) => {
    set((state) => {
      const newPreferences = { ...state.preferences, notificationsEnabled: enabled };
      get().saveToStorage({ ...state, preferences: newPreferences });
      return { preferences: newPreferences };
    });
  },

  loadFromStorage: () => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const data = JSON.parse(stored);
        set({
          favorites: data.favorites || [],
          watchHistory: data.watchHistory || [],
          preferences: data.preferences || {
            notificationsEnabled: true,
            darkMode: true,
          },
          continueWatching: data.continueWatching || [],
        });
      }
    } catch (e) {
      console.error('Failed to load from storage:', e);
    }
  },

  saveToStorage: (state: Partial<AppState>) => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          favorites: state.favorites,
          watchHistory: state.watchHistory,
          preferences: state.preferences,
          continueWatching: state.continueWatching,
        })
      );
    } catch (e) {
      console.error('Failed to save to storage:', e);
    }
  },
}));
