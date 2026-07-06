import React from 'react';
import {
  ScrollView,
  StyleSheet,
  ViewStyle,
} from 'react-native';
import { Spacing } from '@/constants/theme';

interface HorizontalListProps {
  children: React.ReactNode;
  style?: ViewStyle;
  showsHorizontalScrollIndicator?: boolean;
}

export function HorizontalList({
  children,
  style,
  showsHorizontalScrollIndicator = false,
}: HorizontalListProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={showsHorizontalScrollIndicator}
      contentContainerStyle={[styles.contentContainer, style]}
      decelerationRate="fast"
      snapToInterval={undefined}>
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contentContainer: {
    paddingHorizontal: Spacing.md,
    gap: Spacing.md,
  },
});
