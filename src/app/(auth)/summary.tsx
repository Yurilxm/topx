/**
 * Tela de resumo pós-treino.
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useGetWorkout } from '../../context/WorkoutContext';
import { useBackHandler } from '../../hooks/useBackHandler';
import { useHistory } from '../../hooks/useHistory';
import { calculateTotalDuration, Workout } from '../../types/workout';
import { EXERCISE_MODES } from '../../constants/modes';
import { getWorkoutRoute } from '../../utils/workoutRoute';
import { Button } from '../../components/Button';
import { Colors, Spacing, BorderRadius, FontSize, FontWeight } from '../../constants/theme';
import { formatDuration, formatNumber } from '../../utils/format';

interface SessionData {
  workout: Workout;
  completedAt: number;
  duration: number;
  totalReps: number;
  repsBySet: number[];
}

/** Duração medida pela tela de treino; inválida ou ausente vira undefined. */
function parseMeasured(value?: string): number | undefined {
  const parsed = Number(value);
  return value && Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

/** Repetições de cada série ("10,15,8"); qualquer valor inválido descarta a lista. */
function parseRepsBySet(value?: string): number[] | undefined {
  if (!value || !/^\d{1,3}(,\d{1,3})*$/.test(value)) return undefined;
  return value.split(',').map(Number);
}

const goHome = () => router.dismissTo('/(tabs)');

export default function SummaryScreen() {
  // Séries livres informam o que foi feito; no Top tudo sai da configuração
  const params = useLocalSearchParams<{ workoutId?: string; durationMs?: string; repsBySet?: string }>();
  const { workoutId } = params;
  const measuredDuration = parseMeasured(params.durationMs);
  const measuredReps = useMemo(() => parseRepsBySet(params.repsBySet), [params.repsBySet]);

  // Sem isto, voltar reabriria a tela do treino já concluído
  useBackHandler(true, goHome);
  const getWorkout = useGetWorkout();
  const { addSession } = useHistory();

  const workout = useMemo(() => {
    if (!workoutId) return null;
    return getWorkout(workoutId);
  }, [workoutId, getWorkout]);

  // Store completion timestamp in state to avoid impure Date.now() in render
  const [completedAt] = useState<number>(() => Date.now());

  // Dados da sessão
  const session = useMemo((): SessionData | null => {
    if (!workout) return null;
    // No Top o ritmo dita as repetições: cada série completa cumpre o plano
    const repsBySet = measuredReps ?? Array.from({ length: workout.sets }, () => workout.repsPerSet);
    return {
      workout,
      completedAt,
      duration: measuredDuration ?? calculateTotalDuration(workout) * 1000,
      totalReps: repsBySet.reduce((sum, reps) => sum + reps, 0),
      repsBySet,
    };
  }, [workout, completedAt, measuredDuration, measuredReps]);

  const [saveFailed, setSaveFailed] = useState(false);
  const savedRef = useRef(false);

  // Salvar no histórico ao montar
  useEffect(() => {
    if (!workout || !session) {
      router.back();
      return;
    }
    // Uma vez por conclusão, mesmo que o treino mude com a tela aberta
    if (savedRef.current) return;
    savedRef.current = true;
    addSession({
      workoutId: workout.id,
      name: workout.name,
      date: session.completedAt,
      duration: session.duration,
      sets: session.repsBySet.length,
      reps: session.totalReps,
    }).catch((error) => {
      console.warn('Erro ao salvar no histórico:', error);
      setSaveFailed(true);
    });
  }, [workout, session, addSession]);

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
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} accessibilityLabel="Resumo do treino concluído">
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.closeButton}
            onPress={goHome}
            activeOpacity={0.7}
            accessibilityLabel="Fechar"
            accessibilityHint="Toque duas vezes para voltar à lista de treinos"
            accessibilityRole="button"
          >
            <Ionicons name="close" size={28} color={Colors.textPrimary} importantForAccessibility="no" />
          </TouchableOpacity>
        </View>

        {/* Completion badge */}
        <View style={styles.badge} accessibilityLiveRegion="polite">
          <Ionicons name="checkmark-circle" size={64} color={Colors.success} importantForAccessibility="no" />
          <Text style={styles.badgeTitle}>Treino concluído!</Text>
          <Text style={styles.badgeSubtitle}>{session.workout.name}</Text>
          {saveFailed && (
            <Text style={styles.saveError}>Não foi possível salvar no histórico</Text>
          )}
        </View>

        {/* Stats grid */}
        <View style={styles.statsGrid} accessibilityLabel="Estatísticas do treino">
          <StatCard
            label="Tempo total"
            value={formatDuration(session.duration)}
            icon="time"
            color="#45B7D1"
            accessibilityLabel={`Tempo total: ${formatDuration(session.duration)}`}
          />
          <StatCard
            label="Séries completadas"
            value={`${session.repsBySet.length} / ${session.workout.sets}`}
            icon="list"
            color="#4ECDC4"
            accessibilityLabel={`Séries completadas: ${session.repsBySet.length} de ${session.workout.sets}`}
          />
          <StatCard
            label="Total de reps"
            value={formatNumber(session.totalReps)}
            icon="flash"
            color="#FF6B6B"
            accessibilityLabel={`Total de repetições: ${formatNumber(session.totalReps)}`}
          />
          <StatCard
            {...(session.workout.exerciseType === 'manual-reps'
              ? { label: 'Modo', value: EXERCISE_MODES['manual-reps'].label, icon: 'barbell' as const }
              : { label: 'Top usado', value: `Top ${session.workout.top}`, icon: 'trophy' as const })}
            color="#FFD700"
          />
        </View>

        {/* Detalhes do treino */}
        <View style={styles.detailsCard} accessibilityLabel="Detalhes da configuração do treino">
          <Text style={styles.detailsTitle}>Detalhes do treino</Text>
          <View style={styles.detailRow}>
            <View style={styles.detailItem} accessibilityLabel={`Séries: ${session.workout.sets}`}>
              <Text style={styles.detailLabel}>Séries</Text>
              <Text style={styles.detailValue}>{session.workout.sets}</Text>
            </View>
            <View style={styles.detailItem} accessibilityLabel={`Repetições por série: ${session.workout.repsPerSet}`}>
              <Text style={styles.detailLabel}>Reps/série</Text>
              <Text style={styles.detailValue}>{session.workout.repsPerSet}</Text>
            </View>
            <View style={styles.detailItem} accessibilityLabel={`Descanso: ${session.workout.restSeconds} segundos`}>
              <Text style={styles.detailLabel}>Descanso</Text>
              <Text style={styles.detailValue}>{session.workout.restSeconds}s</Text>
            </View>
            <View style={styles.detailItem} accessibilityLabel={`Preparação: ${session.workout.prepSeconds} segundos`}>
              <Text style={styles.detailLabel}>Preparação</Text>
              <Text style={styles.detailValue}>{session.workout.prepSeconds}s</Text>
            </View>
          </View>
        </View>

        {/* Série a série */}
        <View style={styles.detailsCard}>
          <Text style={styles.detailsTitle}>Repetições por série</Text>
          <Text style={styles.detailLabelLeft}>Planejado: {session.workout.repsPerSet} por série</Text>
          {session.repsBySet.map((reps, index) => (
            <SetRow key={index} number={index + 1} reps={reps} planned={session.workout.repsPerSet} />
          ))}
        </View>

        {/* Data/hora */}
        <View style={styles.metaCard} accessibilityLabel={`Concluído em ${dateStr} às ${timeStr}`}>
          <View style={styles.metaRow}>
            <Ionicons name="calendar-outline" size={20} color={Colors.textMuted} importantForAccessibility="no" />
            <Text style={styles.metaText}>{dateStr}</Text>
          </View>
          <View style={styles.metaRow}>
            <Ionicons name="time-outline" size={20} color={Colors.textMuted} importantForAccessibility="no" />
            <Text style={styles.metaText}>{timeStr}</Text>
          </View>
        </View>

        {/* Botões de ação */}
        <View style={styles.actions}>
          <Button
            title="Novo treino"
            variant="large"
            onPress={goHome}
            style={styles.mainAction}
            accessibilityLabel="Criar novo treino"
            accessibilityHint="Toque duas vezes para criar um novo treino"
          />
          <Button
            title="Repetir este"
            variant="secondary"
            onPress={() => router.replace(getWorkoutRoute(workout))}
            style={styles.secondaryAction}
            accessibilityLabel="Repetir este treino"
            accessibilityHint="Toque duas vezes para iniciar o mesmo treino novamente"
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function SetRow({ number, reps, planned }: { number: number; reps: number; planned: number }) {
  const difference = reps - planned;
  const comparison = difference === 0
    ? 'na meta'
    : difference > 0 ? `+${difference} além da meta` : `${-difference} abaixo da meta`;
  return (
    <View
      style={styles.setRow}
      accessible
      accessibilityLabel={`Série ${number}: ${reps} repetições, ${comparison}`}
      testID={`set-row-${number}`}
    >
      <Text style={styles.setName}>Série {number}</Text>
      <Text
        style={[
          styles.setComparison,
          difference > 0 && styles.setAbove,
          difference < 0 && styles.setBelow,
        ]}
      >
        {comparison}
      </Text>
      <Text style={styles.setReps}>{reps} reps</Text>
    </View>
  );
}

interface StatCardProps {
  label: string;
  value: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  color: string;
  accessibilityLabel?: string;
}

function StatCard({ label, value, icon, color, accessibilityLabel }: StatCardProps) {
  return (
    <View style={styles.statCard} accessibilityLabel={accessibilityLabel ?? `${label}: ${value}`} accessibilityRole="image">
      <View style={[styles.statIconBg, { backgroundColor: `${color}20` }]} importantForAccessibility="no">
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
  saveError: {
    fontSize: FontSize.sm,
    color: Colors.error,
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
    textAlign: 'center',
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
  detailLabelLeft: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  setName: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
  },
  setComparison: {
    flex: 1,
    fontSize: FontSize.sm,
    color: Colors.textMuted,
    textAlign: 'right',
  },
  setAbove: {
    color: Colors.success,
  },
  setBelow: {
    color: Colors.warning,
  },
  setReps: {
    minWidth: 76,
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
    textAlign: 'right',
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