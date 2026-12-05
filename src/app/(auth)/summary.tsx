/**
 * Tela de resumo pós-treino.
 */

import React, { useEffect, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Platform,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useGetWorkout } from '../../context/WorkoutContext';
import { useHistory } from '../../hooks/useHistory';
import { Workout } from '../../types/workout';
import { Button } from '../../components/Button';
import { Colors, Spacing, BorderRadius, FontSize, FontWeight } from '../../constants/theme';
import { formatTime, formatDuration, formatNumber } from '../../utils/format';

interface SessionData {
  workout: Workout;
  completedAt: number;
  duration: number;
  totalReps: number;
}

export default function SummaryScreen() {
  const { workoutId } = useLocalSearchParams<{ workoutId?: string }>();
  const getWorkout = useGetWorkout();
  const { addSession } = useHistory();

  const workout = useMemo(() => {
    if (!workoutId) return null;
    return getWorkout(workoutId);
  }, [workoutId, getWorkout]);

  // Dados da sessão
  const session = useMemo((): SessionData | null => {
    if (!workout) return null;
    return {
      workout,
      completedAt: Date.now(),
      duration: workout.sets * (workout.repsPerSet * workout.top + workout.restSeconds + workout.prepSeconds) * 1000,
      totalReps: workout.sets * workout.repsPerSet,
    };
  }, [workout]);

  // Salvar no histórico ao montar
  useEffect(() => {
    if (!workout || !session) {
      router.back();
      return;
    }
    // Adicionar ao histórico (fire and forget)
    addSession({
      workoutId: workout.id,
      name: workout.name,
      date: session.completedAt,
      duration: session.duration,
      sets: session.workout.sets,
      reps: session.totalReps,
    }).catch(console.warn);
  }, [workout, session, addSession, router]);

  if (!session || !workout) return null;

  const date = new Date(session.completedAt);
  const dateStr = date.toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  const timeStr = date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.closeButton}
            onPress={() => router.replace('/(tabs)')}
            activeOpacity={0.7}
            accessibilityLabel="Fechar"
          >
            <Ionicons name="close" size={28} color={Colors.textPrimary} />
          </TouchableOpacity>
        </View>

        {/* Completion badge */}
        <View style={styles.badge}>
          <Ionicons name="checkmark-circle" size={64} color={Colors.success} />
          <Text style={styles.badgeTitle}>Treino concluído!</Text>
          <Text style={styles.badgeSubtitle}>{session.workout.name}</Text>
        </View>

        {/* Stats grid */}
        <View style={styles.statsGrid}>
          <StatCard
            label="Tempo total"
            value={formatDuration(session.duration)}
            icon="time"
            color="#45B7D1"
          />
          <StatCard
            label="Séries completadas"
            value={`${session.workout.sets} / ${session.workout.sets}`}
            icon="list"
            color="#4ECDC4"
          />
          <StatCard
            label="Total de reps"
            value={formatNumber(session.totalReps)}
            icon="flash"
            color="#FF6B6B"
          />
          <StatCard
            label="Top usado"
            value={`Top ${session.workout.top}`}
            icon="trophy"
            color="#FFD700"
          />
        </View>

        {/* Detalhes do treino */}
        <View style={styles.detailsCard}>
          <Text style={styles.detailsTitle}>Detalhes do treino</Text>
          <View style={styles.detailRow}>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Séries</Text>
              <Text style={styles.detailValue}>{session.workout.sets}</Text>
            </View>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Reps/série</Text>
              <Text style={styles.detailValue}>{session.workout.repsPerSet}</Text>
            </View>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Descanso</Text>
              <Text style={styles.detailValue}>{session.workout.restSeconds}s</Text>
            </View>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Preparação</Text>
              <Text style={styles.detailValue}>{session.workout.prepSeconds}s</Text>
            </View>
          </View>
        </View>

        {/* Data/hora */}
        <View style={styles.metaCard}>
          <View style={styles.metaRow}>
            <Ionicons name="calendar-outline" size={20} color={Colors.textMuted} />
            <Text style={styles.metaText}>{dateStr}</Text>
          </View>
          <View style={styles.metaRow}>
            <Ionicons name="time-outline" size={20} color={Colors.textMuted} />
            <Text style={styles.metaText}>{timeStr}</Text>
          </View>
        </View>

        {/* Botões de ação */}
        <View style={styles.actions}>
          <Button
            title="Novo treino"
            variant="large"
            onPress={() => router.replace('/(tabs)')}
            style={styles.mainAction}
          />
          <Button
            title="Repetir este"
            variant="secondary"
            onPress={() => router.push({
              pathname: '/(auth)/workout',
              params: { workoutId: workoutId || '' },
            })}
            style={styles.secondaryAction}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

interface StatCardProps {
  label: string;
  value: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  color: string;
}

function StatCard({ label, value, icon, color }: StatCardProps) {
  return (
    <View style={styles.statCard}>
      <View style={[styles.statIconBg, { backgroundColor: `${color}20` }]}>
        <Ionicons name={icon} size={28} color={color} />
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.xxl,
    gap: Spacing.xl,
  },
  header: {
    paddingTop: Spacing.md,
    alignItems: 'flex-end',
  },
  closeButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.xl,
  },
  badgeTitle: {
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
  },
  badgeSubtitle: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
    justifyContent: 'space-between',
  },
  statCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: Colors.backgroundSecondary,
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    alignItems: 'center',
    gap: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statIconBg: {
    width: 56,
    height: 56,
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValue: {
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
  },
  statLabel: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    textAlign: 'center',
  },
  detailsCard: {
    backgroundColor: Colors.backgroundSecondary,
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.md,
  },
  detailsTitle: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
    color: Colors.textPrimary,
  },
  detailRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  detailItem: {
    flex: 1,
    minWidth: '40%',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  detailLabel: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    textAlign: 'center',
  },
  detailValue: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
  },
  metaCard: {
    backgroundColor: Colors.backgroundSecondary,
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.sm,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  metaText: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
  },
  actions: {
    gap: Spacing.md,
    marginTop: Spacing.md,
  },
  mainAction: {
    width: '100%',
  },
  secondaryAction: {
    width: '100%',
  },
});