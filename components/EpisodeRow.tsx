import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
} from 'react-native';
import { Play, Clock, Heart } from 'lucide-react-native';
import { Episode } from '@/types';
import { Colors, BorderRadius, Spacing, FontSizes } from '@/constants/theme';

interface EpisodeRowProps {
  episode: Episode;
  onPress: () => void;
  onFavorite?: () => void;
  isFavorite?: boolean;
  progress?: number;
  showProgress?: boolean;
}

export function EpisodeRow({
  episode,
  onPress,
  onFavorite,
  isFavorite,
  progress,
  showProgress = false,
}: EpisodeRowProps) {
  return (
    <TouchableOpacity
      style={styles.container}
      onPress={onPress}
      activeOpacity={0.8}>
      <View style={styles.thumbnailContainer}>
        <Image
          source={{ uri: episode.thumbnailUrl }}
          style={styles.thumbnail}
          resizeMode="cover"
        />
        <View style={styles.playOverlay}>
          <Play size={20} color={Colors.text} fill={Colors.text} />
        </View>
        {showProgress && progress !== undefined && progress > 0 && (
          <View style={styles.progressContainer}>
            <View style={[styles.progressBar, { width: `${progress * 100}%` }]} />
          </View>
        )}
        <View style={styles.durationBadge}>
          <Clock size={10} color={Colors.text} />
          <Text style={styles.durationText}>
            {Math.floor(episode.duration / 60)}:{(episode.duration % 60).toString().padStart(2, '0')}
          </Text>
        </View>
      </View>
      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={2}>
          {episode.title}
        </Text>
        <Text style={styles.description} numberOfLines={2}>
          {episode.description}
        </Text>
        <View style={styles.metaRow}>
          <Text style={styles.meta}>
            S{episode.seasonNumber} E{episode.episodeNumber}
          </Text>
          <Text style={styles.category}>{episode.category}</Text>
        </View>
      </View>
      {onFavorite && (
        <TouchableOpacity style={styles.favoriteButton} onPress={onFavorite}>
          <Heart
            size={22}
            color={isFavorite ? Colors.primary : Colors.textSecondary}
            fill={isFavorite ? Colors.primary : 'transparent'}
          />
        </TouchableOpacity>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    backgroundColor: Colors.backgroundSecondary,
    marginBottom: Spacing.sm,
    borderRadius: BorderRadius.lg,
  },
  thumbnailContainer: {
    width: 120,
    height: 68,
    borderRadius: BorderRadius.md,
    overflow: 'hidden',
    backgroundColor: Colors.backgroundTertiary,
  },
  thumbnail: {
    width: '100%',
    height: '100%',
  },
  playOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: Colors.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    opacity: 0,
  },
  progressContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  progressBar: {
    height: '100%',
    backgroundColor: Colors.primary,
  },
  durationBadge: {
    position: 'absolute',
    bottom: Spacing.xs,
    right: Spacing.xs,
    backgroundColor: 'rgba(0,0,0,0.8)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: BorderRadius.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  durationText: {
    color: Colors.text,
    fontSize: FontSizes.xs,
    fontFamily: 'Inter-Regular',
  },
  info: {
    flex: 1,
    paddingHorizontal: Spacing.md,
    justifyContent: 'center',
  },
  title: {
    color: Colors.text,
    fontSize: FontSizes.lg,
    fontFamily: 'Inter-SemiBold',
    marginBottom: Spacing.xs,
  },
  description: {
    color: Colors.textSecondary,
    fontSize: FontSizes.sm,
    fontFamily: 'Inter-Regular',
    marginBottom: Spacing.xs,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  meta: {
    color: Colors.textMuted,
    fontSize: FontSizes.sm,
    fontFamily: 'Inter-Regular',
  },
  category: {
    color: Colors.primary,
    fontSize: FontSizes.sm,
    fontFamily: 'Inter-Medium',
  },
  favoriteButton: {
    justifyContent: 'center',
    padding: Spacing.sm,
  },
});
