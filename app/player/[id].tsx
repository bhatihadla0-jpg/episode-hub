import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  StyleSheet,
  Text,
  TouchableOpacity,
  Dimensions,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useRouter, useLocalSearchParams, Stack } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import {
  X,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  ChevronLeft,
  Heart,
} from 'lucide-react-native';
import { Episode } from '@/types';
import { EpisodesService } from '@/lib/supabase';
import { useAppStore } from '@/store/appStore';
import { Colors, Spacing, FontSizes, BorderRadius } from '@/constants/theme';

const { width, height } = Dimensions.get('window');

const PLAYBACK_SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];

export default function PlayerScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [episode, setEpisode] = useState<Episode | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showControls, setShowControls] = useState(true);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const controlsTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const timeUpdateIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const favorites = useAppStore((state) => state.favorites);
  const addToFavorites = useAppStore((state) => state.addToFavorites);
  const removeFromFavorites = useAppStore((state) => state.removeFromFavorites);
  const updateWatchProgress = useAppStore((state) => state.updateWatchProgress);
  const getWatchProgress = useAppStore((state) => state.getWatchProgress);

  const player = useVideoPlayer(episode?.videoUrl || '', (player) => {
    if (episode) {
      player.loop = false;
      player.muted = isMuted;
      player.play();
    }
  });

  useEffect(() => {
    loadEpisode();
    return () => {
      if (controlsTimeoutRef.current) {
        clearTimeout(controlsTimeoutRef.current);
      }
      if (timeUpdateIntervalRef.current) {
        clearInterval(timeUpdateIntervalRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (episode && episode.videoUrl) {
      player.replace(episode.videoUrl);

      // Resume from watch progress
      const progress = getWatchProgress(episode.id);
      if (progress && progress.progress > 0) {
        setTimeout(() => {
          player.currentTime = progress.progress;
          setCurrentTime(progress.progress);
        }, 100);
      }

      player.play();
      setIsPlaying(true);

      // Start time update interval
      timeUpdateIntervalRef.current = setInterval(() => {
        try {
          const time = player.currentTime;
          setCurrentTime(time || 0);
        } catch (e) {
          // Ignore errors
        }
      }, 500);
    }

    return () => {
      if (timeUpdateIntervalRef.current) {
        clearInterval(timeUpdateIntervalRef.current);
      }
    };
  }, [episode?.videoUrl]);

  // Cleanup and save progress on unmount
  useEffect(() => {
    return () => {
      if (episode && currentTime > 0) {
        updateWatchProgress(episode.id, currentTime, episode.duration);
      }
    };
  }, [currentTime]);

  const loadEpisode = async () => {
    if (!id) return;
    try {
      setLoading(true);
      setError(null);
      const data = await EpisodesService.getById(id);
      if (data) {
        setEpisode(data);
        await EpisodesService.incrementViews(id);
      } else {
        setError('Episode not found');
      }
    } catch (err) {
      console.error('Failed to load episode:', err);
      setError('Failed to load episode');
    } finally {
      setLoading(false);
    }
  };

  const resetControlsTimeout = () => {
    if (controlsTimeoutRef.current) {
      clearTimeout(controlsTimeoutRef.current);
    }
    if (showControls) {
      controlsTimeoutRef.current = setTimeout(() => {
        setShowControls(false);
      }, 4000);
    }
  };

  const toggleControls = () => {
    setShowControls(!showControls);
    resetControlsTimeout();
  };

  const togglePlayPause = () => {
    try {
      if (isPlaying) {
        player.pause();
        setIsPlaying(false);
      } else {
        player.play();
        setIsPlaying(true);
      }
      resetControlsTimeout();
    } catch (e) {
      console.error('Play/pause error:', e);
    }
  };

  const skipBack = () => {
    try {
      const newTime = Math.max(0, currentTime - 10);
      player.currentTime = newTime;
      setCurrentTime(newTime);
      resetControlsTimeout();
    } catch (e) {
      console.error('Skip back error:', e);
    }
  };

  const skipForward = () => {
    if (episode) {
      try {
        const newTime = Math.min(episode.duration, currentTime + 10);
        player.currentTime = newTime;
        setCurrentTime(newTime);
        resetControlsTimeout();
      } catch (e) {
        console.error('Skip forward error:', e);
      }
    }
  };

  const toggleMute = () => {
    try {
      const newMuted = !isMuted;
      player.muted = newMuted;
      setIsMuted(newMuted);
      resetControlsTimeout();
    } catch (e) {
      console.error('Mute toggle error:', e);
    }
  };

  const cyclePlaybackSpeed = () => {
    const currentIndex = PLAYBACK_SPEEDS.indexOf(playbackSpeed);
    const nextIndex = (currentIndex + 1) % PLAYBACK_SPEEDS.length;
    const nextSpeed = PLAYBACK_SPEEDS[nextIndex];
    try {
      player.playbackRate = nextSpeed;
      setPlaybackSpeed(nextSpeed);
      setShowSpeedMenu(true);
      setTimeout(() => setShowSpeedMenu(false), 1500);
      resetControlsTimeout();
    } catch (e) {
      console.error('Playback speed error:', e);
    }
  };

  const handleProgressPress = (event: any) => {
    const { locationX } = event.nativeEvent;
    const progressBarWidth = width - Spacing.lg * 2;
    const progress = locationX / progressBarWidth;
    if (episode) {
      const newTime = progress * episode.duration;
      try {
        player.currentTime = newTime;
        setCurrentTime(newTime);
      } catch (e) {
        console.error('Seek error:', e);
      }
      resetControlsTimeout();
    }
  };

  const handleFavorite = () => {
    if (!episode) return;
    if (favorites.includes(episode.id)) {
      removeFromFavorites(episode.id);
    } else {
      addToFavorites(episode.id);
    }
    resetControlsTimeout();
  };

  const handleClose = () => {
    if (episode) {
      updateWatchProgress(episode.id, currentTime, episode.duration);
    }
    router.back();
  };

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const progress = episode ? currentTime / episode.duration : 0;
  const isFavorite = episode ? favorites.includes(episode.id) : false;

  if (loading) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Loading episode...</Text>
        </View>
      </>
    );
  }

  if (error || !episode) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error || 'Episode not found'}</Text>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Text style={styles.backButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </>
    );
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.container}>
        <TouchableOpacity
          style={styles.videoContainer}
          activeOpacity={1}
          onPress={toggleControls}>
          <VideoView
            player={player}
            style={styles.video}
            nativeControls={false}
            contentFit="contain"
          />

          {/* Controls Overlay */}
          {showControls && (
            <View style={styles.controlsOverlay}>
              {/* Top Controls */}
              <View style={styles.topControls}>
                <TouchableOpacity
                  style={styles.closeButton}
                  onPress={handleClose}>
                  <ChevronLeft size={28} color={Colors.text} />
                </TouchableOpacity>
                <View style={styles.titleContainer}>
                  <Text style={styles.episodeTitle} numberOfLines={1}>
                    {episode.title}
                  </Text>
                  <Text style={styles.episodeMeta}>
                    S{episode.seasonNumber} E{episode.episodeNumber}
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.favoriteButton}
                  onPress={handleFavorite}>
                  <Heart
                    size={24}
                    color={isFavorite ? Colors.primary : Colors.text}
                    fill={isFavorite ? Colors.primary : 'transparent'}
                  />
                </TouchableOpacity>
              </View>

              {/* Center Controls */}
              <View style={styles.centerControls}>
                <TouchableOpacity style={styles.skipButton} onPress={skipBack}>
                  <View style={styles.skipInner}>
                    <SkipBack size={28} color={Colors.text} />
                    <Text style={styles.skipText}>10s</Text>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.playPauseButton}
                  onPress={togglePlayPause}>
                  {isPlaying ? (
                    <Pause size={36} color={Colors.text} fill={Colors.text} />
                  ) : (
                    <Play size={36} color={Colors.text} fill={Colors.text} />
                  )}
                </TouchableOpacity>

                <TouchableOpacity style={styles.skipButton} onPress={skipForward}>
                  <View style={styles.skipInner}>
                    <SkipForward size={28} color={Colors.text} />
                    <Text style={styles.skipText}>10s</Text>
                  </View>
                </TouchableOpacity>
              </View>

              {/* Bottom Controls */}
              <View style={styles.bottomControls}>
                {/* Progress Bar */}
                <TouchableOpacity
                  style={styles.progressBarContainer}
                  onPress={handleProgressPress}>
                  <View style={styles.progressBar}>
                    <View
                      style={[styles.progressFill, { width: `${progress * 100}%` }]}
                    />
                    <View
                      style={[
                        styles.progressThumb,
                        { left: `${progress * 100}%` },
                      ]}
                    />
                  </View>
                </TouchableOpacity>

                <View style={styles.timeRow}>
                  <Text style={styles.timeText}>
                    {formatTime(currentTime)} / {formatTime(episode.duration)}
                  </Text>
                  <View style={styles.bottomActions}>
                    <TouchableOpacity
                      style={styles.actionButton}
                      onPress={toggleMute}>
                      {isMuted ? (
                        <VolumeX size={20} color={Colors.text} />
                      ) : (
                        <Volume2 size={20} color={Colors.text} />
                      )}
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.actionButton}
                      onPress={cyclePlaybackSpeed}>
                      <Text style={styles.speedText}>{playbackSpeed}x</Text>
                    </TouchableOpacity>
                    {showSpeedMenu && (
                      <View style={styles.speedMenu}>
                        <Text style={styles.speedMenuText}>{playbackSpeed}x Speed</Text>
                      </View>
                    )}
                  </View>
                </View>
              </View>
            </View>
          )}
        </TouchableOpacity>

        {/* Episode Info */}
        {showControls && (
          <View style={styles.infoPanel}>
            <Text style={styles.description} numberOfLines={3}>
              {episode.description}
            </Text>
            <View style={styles.metaRow}>
              <Text style={styles.category}>{episode.category}</Text>
              <Text style={styles.views}>{episode.views} views</Text>
            </View>
          </View>
        )}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  videoContainer: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  video: {
    width: '100%',
    height: '100%',
  },
  controlsOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  topControls: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: Platform.OS === 'ios' ? 50 : 30,
    paddingHorizontal: Spacing.md,
  },
  closeButton: {
    padding: Spacing.xs,
  },
  titleContainer: {
    flex: 1,
    marginHorizontal: Spacing.md,
  },
  episodeTitle: {
    color: Colors.text,
    fontSize: FontSizes.lg,
    fontFamily: 'Inter-SemiBold',
  },
  episodeMeta: {
    color: Colors.textSecondary,
    fontSize: FontSizes.sm,
    fontFamily: 'Inter-Regular',
    marginTop: 2,
  },
  favoriteButton: {
    padding: Spacing.sm,
  },
  centerControls: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.xxl,
  },
  skipButton: {
    alignItems: 'center',
    padding: Spacing.lg,
  },
  skipInner: {
    alignItems: 'center',
  },
  skipText: {
    color: Colors.text,
    fontSize: FontSizes.xs,
    marginTop: 4,
    fontFamily: 'Inter-Medium',
  },
  playPauseButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bottomControls: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Platform.OS === 'ios' ? 40 : 20,
  },
  progressBarContainer: {
    height: 30,
    justifyContent: 'center',
  },
  progressBar: {
    height: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 2,
    position: 'relative',
  },
  progressFill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: Colors.primary,
    borderRadius: 2,
  },
  progressThumb: {
    position: 'absolute',
    top: -4,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: Colors.primary,
    marginLeft: -6,
  },
  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.sm,
  },
  timeText: {
    color: Colors.text,
    fontSize: FontSizes.sm,
    fontFamily: 'Inter-Regular',
  },
  bottomActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  actionButton: {
    padding: Spacing.sm,
    minWidth: 40,
    alignItems: 'center',
  },
  speedText: {
    color: Colors.text,
    fontSize: FontSizes.sm,
    fontFamily: 'Inter-SemiBold',
  },
  speedMenu: {
    position: 'absolute',
    bottom: 50,
    right: 0,
    backgroundColor: Colors.backgroundSecondary,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
  },
  speedMenuText: {
    color: Colors.text,
    fontSize: FontSizes.sm,
    fontFamily: 'Inter-Medium',
  },
  infoPanel: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 50 : 30,
    left: Spacing.lg,
    right: Spacing.lg,
    paddingLeft: 10,
  },
  description: {
    color: Colors.textSecondary,
    fontSize: FontSizes.sm,
    fontFamily: 'Inter-Regular',
    marginBottom: Spacing.sm,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  category: {
    color: Colors.primary,
    fontSize: FontSizes.sm,
    fontFamily: 'Inter-SemiBold',
  },
  views: {
    color: Colors.textMuted,
    fontSize: FontSizes.sm,
    fontFamily: 'Inter-Regular',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
  },
  loadingText: {
    color: Colors.textSecondary,
    fontSize: FontSizes.md,
    fontFamily: 'Inter-Regular',
    marginTop: Spacing.md,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
    padding: Spacing.lg,
  },
  errorText: {
    color: Colors.text,
    fontSize: FontSizes.lg,
    fontFamily: 'Inter-Medium',
    textAlign: 'center',
    marginBottom: Spacing.lg,
  },
  backButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.full,
  },
  backButtonText: {
    color: Colors.text,
    fontSize: FontSizes.md,
    fontFamily: 'Inter-SemiBold',
  },
});
