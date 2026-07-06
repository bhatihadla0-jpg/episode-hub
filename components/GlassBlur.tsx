import React from 'react';
import {
  View,
  StyleSheet,
  ViewStyle,
  Platform,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { Colors, BorderRadius, Spacing } from '@/constants/theme';

interface GlassBlurProps {
  children: React.ReactNode;
  style?: ViewStyle;
  intensity?: number;
}

export function GlassBlur({
  children,
  style,
  intensity = 20,
}: GlassBlurProps) {
  if (Platform.OS === 'web') {
    return (
      <View style={[styles.webGlass, style]}>
        {children}
      </View>
    );
  }

  return (
    <BlurView intensity={intensity} tint="dark" style={[styles.glass, style]}>
      {children}
    </BlurView>
  );
}

const styles = StyleSheet.create({
  glass: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: BorderRadius.lg,
    overflow: 'hidden',
  },
  webGlass: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: BorderRadius.lg,
    overflow: 'hidden',
    backdropFilter: 'blur(10px)',
  },
});
