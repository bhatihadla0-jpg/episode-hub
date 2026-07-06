export interface Episode {
  id: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  videoUrl: string;
  seasonNumber: number;
  episodeNumber: number;
  category: string;
  createdAt: string;
  expiresAt: string | null;
  duration: number;
  views: number;
}

export interface WatchProgress {
  episodeId: string;
  progress: number;
  lastWatchedAt: string;
  completed: boolean;
}

export interface UserPreferences {
  notificationsEnabled: boolean;
  darkMode: boolean;
}

export interface Category {
  id: string;
  name: string;
  icon: string;
}

export type TabRoute = 'index' | 'favorites' | 'history' | 'settings';

export interface VideoPlayerState {
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  playbackRate: number;
  isFullscreen: boolean;
  isMuted: boolean;
}