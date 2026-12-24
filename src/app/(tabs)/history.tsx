/**
 * Tela de histórico de treinos.
 */

import React, { useCallback, useState } from 'react';
import {
  Alert,
  View,
  Text,
  FlatList,
  StyleSheet,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useGetWorkout } from '../../context/WorkoutContext';
import { useHistory } from '../../hooks/useHistory';
import { HistoryItem } from '../../utils/historyStorage';
import { HistoryItemSkeleton } from '../../components/Loading';
import { Colors, Spacing, BorderRadius, FontSize, FontWeight } from '../../constants/theme';
import { formatDuration } from '../../utils/format';
import { getWorkoutRoute } from '../../utils/workoutRoute';

export default function HistoryScreen() {
  const { history, isLoading, refreshHistory } = useHistory();
  const getWorkout = useGetWorkout();
  const [refreshing, setRefreshing] = useState(false);

  // A aba continua montada enquanto o treino acontece em outra tela
  useFocusEffect(useCallback(() => {
    void refreshHistory();
  }, [refreshHistory]));

  const handleRepeat = (item: HistoryItem) => {
    const workout = getWorkout(item.workoutId);
    if (workout) {
      router.push(getWorkoutRoute(workout));
    } else {
      Alert.alert('Treino excluído', 'Este treino não está mais na sua lista.');
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    refreshHistory().then(() => setRefreshing(false));
  };

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    const today = new Date();
    const yesterday = new Date(today.getTime() - 86400000);

    if (date.toDateString() === today.toDateString()) {
      return 'Hoje, ' + date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    }
    if (date.toDateString() === yesterday.toDateString()) {
      return 'Ontem, ' + date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    }
    return date.toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' }) +
      ' às ' + date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  };

  const renderItem = ({ item }: { item: HistoryItem }) => (
    <TouchableOpacity
      style={styles.historyItem}
      onPress={() => handleRepeat(item)}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={item.name}
      accessibilityHint={`Treino concluído em ${formatDate(item.date)}. ${item.sets} séries, ${item.reps} repetições, duração ${formatDuration(item.duration)}. Toque para repetir.`}
    >
      <View style={styles.itemLeft}>
        <View style={styles.itemIcon} importantForAccessibility="no">
          <Ionicons name="checkmark-circle" size={24} color={Colors.success} />
        </View>
        <View style={styles.itemInfo}>
          <Text style={styles.itemName}>{item.name}</Text>
          <Text style={styles.itemMeta}>
            {item.sets} séries · {item.reps} reps · {formatDuration(item.duration)}
          </Text>
        </View>
      </View>
      <Text style={styles.itemDate}>{formatDate(item.date)}</Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Histórico</Text>
        <Text style={styles.headerSubtitle}>
          {history.length} treino{history.length !== 1 ? 's' : ''} completado{history.length !== 1 ? 's' : ''}
        </Text>
      </View>

      {isLoading ? (
        <View style={styles.listContent} accessibilityLiveRegion="polite">
          <HistoryItemSkeleton />
          <HistoryItemSkeleton />
          <HistoryItemSkeleton />
          <HistoryItemSkeleton />
        </View>
      ) : (
        <FlatList
          data={history}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={[Colors.accent]} />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="time-outline" size={64} color={Colors.textMuted} />
              <Text style={styles.emptyTitle}>Nenhum treino registrado</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.md,
  },
  headerTitle: {
    fontSize: FontSize.xxxl,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
  },
  headerSubtitle: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    marginTop: Spacing.xs,
  },
  listContent: {
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.xxl,
    gap: Spacing.sm,
  },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.backgroundSecondary,
    borderRadius: BorderRadius.xl,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  itemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    flex: 1,
  },
  itemIcon: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.md,
    backgroundColor: '#e8f8f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemInfo: {
    gap: Spacing.xs,
  },
  itemName: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
    color: Colors.textPrimary,
  },
  itemMeta: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  itemDate: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
    marginLeft: Spacing.md,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
    gap: Spacing.lg,
  },
  emptyTitle: {
    fontSize: FontSize.xl,
    fontWeight: FontWeight.semibold,
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  createButton: {
    marginTop: Spacing.md,
    width: '80%',
  },
});