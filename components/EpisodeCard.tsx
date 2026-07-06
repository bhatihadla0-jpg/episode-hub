import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Dimensions,
} from 'react-native';
import { Play, Clock } from 'lucide-react-native';
import { Episode } from '@/types';
import { Colors, BorderRadius, Spacing, FontSizes } from '@/constants/theme';

interface EpisodeCardProps {
  episode: Episode;
  onPress: () => void;
  progress?: number;
  size?: 'small' | 'medium' | 'large';
}

const { width } = Dimensions.get('window');

export function EpisodeCard({
  episode,
  onPress,
  progress,
  size = 'medium',
}: EpisodeCardProps) {
  const cardWidth = {
    small: width * 0.28,
    medium: width * 0.4,
    large: width * 0.6,
  }[size];

  const cardHeight = cardWidth * 0.56;

  return (
    <TouchableOpacity
      style={[styles.container, { width: cardWidth }]}
      onPress={onPress}
      activeOpacity={0.8}>
      <View style={[styles.thumbnailContainer, { height: cardHeight }]}>
        <Image
          source={{ uri: episode.thumbnailUrl }}
          style={styles.thumbnail}
          resizeMode="cover"
        />
        <View style={styles.overlay}>
          <View style={styles.playButton}>
            <Play size={24} color={Colors.text} fill={Colors.text} />
          </View>
        </View>
        {progress !== undefined && progress > 0 && (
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
        <Text style={styles.meta}>
          S{episode.seasonNumber} E{episode.episodeNumber}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    marginRight: Spacing.md,
  },
  thumbnailContainer: {
    borderRadius: BorderRadius.md,
    overflow: 'hidden',
    backgroundColor: Colors.backgroundSecondary,
  },
  thumbnail: {
    width: '100%',
    height: '100%',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: Colors.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    opacity: 0,
  },
  playButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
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
    marginTop: Spacing.sm,
  },
  title: {
    color: Colors.text,
    fontSize: FontSizes.md,
    fontFamily: 'Inter-SemiBold',
    lineHeight: 20,
  },
  meta: {
    color: Colors.textSecondary,
    fontSize: FontSizes.sm,
    fontFamily: 'Inter-Regular',
    marginTop: Spacing.xs,
  },
});
