import React, { useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  Animated,
  ViewStyle,
  Dimensions,
} from 'react-native';
import { Colors, BorderRadius, Spacing } from '@/constants/theme';

interface SkeletonProps {
  width?: number | string;
  height?: number;
  borderRadius?: number;
  style?: ViewStyle;
}

const { width } = Dimensions.get('window');

export function Skeleton({
  width: skeletonWidth = '100%',
  height = 20,
  borderRadius = BorderRadius.md,
  style,
}: SkeletonProps) {
  const animatedValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(animatedValue, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(animatedValue, {
          toValue: 0,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [animatedValue]);

  const opacity = animatedValue.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 0.7],
  });

  return (
    <Animated.View
      style={[
        styles.skeleton,
        {
          width: skeletonWidth,
          height,
          borderRadius,
          opacity,
        },
        style,
      ]}
    />
  );
}

export function EpisodeCardSkeleton() {
  const cardWidth = width * 0.4;
  const cardHeight = cardWidth * 0.56;

  return (
    <View style={[styles.cardContainer, { width: cardWidth }]}>
      <Skeleton
        width={cardWidth}
        height={cardHeight}
        borderRadius={BorderRadius.md}
      />
      <Skeleton
        width={cardWidth * 0.8}
        height={14}
        borderRadius={BorderRadius.sm}
        style={{ marginTop: Spacing.sm }}
      />
      <Skeleton
        width={cardWidth * 0.4}
        height={12}
        borderRadius={BorderRadius.sm}
        style={{ marginTop: Spacing.xs }}
      />
    </View>
  );
}

export function EpisodeRowSkeleton() {
  return (
    <View style={styles.rowContainer}>
      <Skeleton width={120} height={68} borderRadius={BorderRadius.md} />
      <View style={styles.rowInfo}>
        <Skeleton width="80%" height={16} borderRadius={BorderRadius.sm} />
        <Skeleton
          width="60%"
          height={12}
          borderRadius={BorderRadius.sm}
          style={{ marginTop: Spacing.sm }}
        />
        <Skeleton
          width="40%"
          height={12}
          borderRadius={BorderRadius.sm}
          style={{ marginTop: Spacing.xs }}
        />
      </View>
    </View>
  );
}

export function HorizontalSkeletonList() {
  return (
    <View style={styles.horizontalList}>
      {Array.from({ length: 5 }).map((_, index) => (
        <EpisodeCardSkeleton key={index} />
      ))}
    </View>
  );
}

export function VerticalSkeletonList() {
  return (
    <View style={styles.verticalList}>
      {Array.from({ length: 6 }).map((_, index) => (
        <EpisodeRowSkeleton key={index} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  skeleton: {
    backgroundColor: Colors.backgroundTertiary,
  },
  cardContainer: {
    marginRight: Spacing.md,
    backgroundColor: Colors.backgroundSecondary,
    borderRadius: BorderRadius.md,
    padding: Spacing.xs,
  },
  rowContainer: {
    flexDirection: 'row',
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    backgroundColor: Colors.backgroundSecondary,
    marginBottom: Spacing.sm,
    borderRadius: BorderRadius.lg,
  },
  rowInfo: {
    flex: 1,
    paddingHorizontal: Spacing.md,
    justifyContent: 'center',
  },
  horizontalList: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.md,
    gap: Spacing.md,
  },
  verticalList: {
    paddingHorizontal: Spacing.md,
    gap: Spacing.sm,
  },
});
