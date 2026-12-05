/**
 * Componentes de loading e skeleton screens.
 */

import React from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, BorderRadius, FontSize, FontWeight } from '../constants/theme';

interface LoadingProps {
  message?: string;
  size?: 'small' | 'large';
  fullScreen?: boolean;
}

export function Loading({ message = 'Carregando...', size = 'large', fullScreen = true }: LoadingProps) {
  const content = (
    <View style={styles.content} accessibilityLiveRegion="polite" accessibilityLabel={message}>
      <ActivityIndicator size={size} color={Colors.accent} />
      {message && <Text style={styles.message}>{message}</Text>}
    </View>
  );

  if (fullScreen) {
    return (
      <View style={styles.fullScreen} importantForAccessibility="yes">
        {content}
      </View>
    );
  }

  return content;
}

interface SkeletonProps {
  width?: number | string;
  height?: number;
  borderRadius?: number;
  animation?: 'pulse' | 'wave' | 'none';
}

export function Skeleton({ width = '100%', height = 20, borderRadius = BorderRadius.md, animation = 'pulse' }: SkeletonProps) {
  return (
    <View
      style={[
        styles.skeleton,
        { width, height, borderRadius },
        animation === 'pulse' && styles.pulse,
        animation === 'wave' && styles.wave,
      ]}
      importantForAccessibility="no-hide-descendants"
    />
  );
}

export function ScreenSkeleton() {
  return (
    <View style={styles.screenSkeleton} importantForAccessibility="no-hide-descendants">
      <View style={styles.skeletonRow}>
        <Skeleton width={120} height={28} borderRadius={BorderRadius.md} />
      </View>
      <View style={{ marginTop: Spacing.md }}>
        <Skeleton height={12} />
      </View>
      <View style={{ marginTop: Spacing.xs }}>
        <Skeleton height={12} />
      </View>
      <View style={{ marginTop: Spacing.lg, flexDirection: 'row', gap: Spacing.md }}>
        <Skeleton width="45%" height={100} borderRadius={BorderRadius.xl} />
        <Skeleton width="45%" height={100} borderRadius={BorderRadius.xl} />
      </View>
      <View style={{ marginTop: Spacing.lg, flexDirection: 'row', gap: Spacing.md }}>
        <Skeleton width="45%" height={100} borderRadius={BorderRadius.xl} />
        <Skeleton width="45%" height={100} borderRadius={BorderRadius.xl} />
      </View>
    </View>
  );
}

export function WorkoutCardSkeleton() {
  return (
    <View style={styles.cardSkeleton} importantForAccessibility="no-hide-descendants">
      <View style={styles.cardHeader}>
        <Skeleton width={150} height={20} borderRadius={BorderRadius.sm} />
        <Skeleton width={80} height={14} borderRadius={BorderRadius.sm} />
      </View>
      <View style={{ marginTop: Spacing.md }}>
        <Skeleton height={12} />
      </View>
      <View style={styles.cardFooter}>
        <Skeleton width={60} height={12} borderRadius={BorderRadius.sm} />
        <Skeleton width={60} height={12} borderRadius={BorderRadius.sm} />
        <Skeleton width={60} height={12} borderRadius={BorderRadius.sm} />
      </View>
    </View>
  );
}

export function HistoryItemSkeleton() {
  return (
    <View style={styles.historySkeleton} importantForAccessibility="no-hide-descendants">
      <View style={styles.historyLeft}>
        <Skeleton width={44} height={44} borderRadius={BorderRadius.md} />
        <View style={{ gap: Spacing.xs }}>
          <Skeleton width={120} height={18} borderRadius={BorderRadius.sm} />
          <Skeleton width={150} height={12} borderRadius={BorderRadius.sm} />
        </View>
      </View>
      <Skeleton width={80} height={14} borderRadius={BorderRadius.sm} />
    </View>
  );
}

const styles = StyleSheet.create({
  fullScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.background,
  },
  content: {
    alignItems: 'center',
    gap: Spacing.md,
  },
  message: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
  },
  skeleton: {
    backgroundColor: Colors.backgroundTertiary,
    overflow: 'hidden',
  },
  pulse: {
    // Animation handled by reanimated or CSS
  },
  wave: {
    // Animation handled by reanimated or CSS
  },
  screenSkeleton: {
    padding: Spacing.md,
    gap: Spacing.md,
  },
  skeletonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardSkeleton: {
    backgroundColor: Colors.backgroundSecondary,
    borderRadius: BorderRadius.xl,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.sm,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: Spacing.sm,
  },
  historySkeleton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.backgroundSecondary,
    borderRadius: BorderRadius.xl,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  historyLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    flex: 1,
  },
});