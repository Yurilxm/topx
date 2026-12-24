/**
 * Tela do modo "Séries livres" (barra, abdominal, agachamento…).
 * Preparação e descanso são cronometrados; a série termina quando o usuário a conclui.
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useGetWorkout, useWorkouts } from '../../context/WorkoutContext';
import { Workout } from '../../types/workout';
import { Button } from '../../components/Button';
import { ConfirmModal } from '../../components/ConfirmModal';
import { RepCounter } from '../../components/RepCounter';
import { Colors, Spacing, BorderRadius, FontSize, FontWeight, PhaseConfig } from '../../constants/theme';
import { useBackHandler } from '../../hooks/useBackHandler';
import { useKeepAwake } from '../../hooks/useKeepAwake';
import { useSeriesSession } from '../../hooks/useSeriesSession';
import { useSettings } from '../../hooks/useSettings';
import { formatTime } from '../../utils/format';
import { getWorkoutRoute } from '../../utils/workoutRoute';
import { MAX_REPS, SeriesState } from '../../utils/seriesSession';

export default function WorkoutManualScreen() {
  const { workoutId, start } = useLocalSearchParams<{ workoutId?: string; start?: string }>();
  const { isLoading } = useWorkouts();
  const getWorkout = useGetWorkout();
  const workout = workoutId ? getWorkout(workoutId) : undefined;
  const isSeries = workout?.exerciseType === 'manual-reps';

  useEffect(() => {
    if (isLoading || isSeries) return;
    if (workout) {
      router.replace(getWorkoutRoute(workout));
    } else {
      router.dismissTo('/(tabs)');
    }
  }, [isLoading, isSeries, workout]);

  // A key garante uma sessão nova se a rota receber outro treino
  return workout && isSeries ? <SeriesSession key={workout.id} workout={workout} startNow={start === '1'} /> : null;
}

function SeriesSession({ workout, startNow }: { workout: Workout; startNow: boolean }) {
  const { keepAwake } = useSettings();
  const [confirm, setConfirm] = useState<'stop' | 'restart' | null>(null);

  const handleComplete = useCallback((final: SeriesState) => {
    router.replace({
      pathname: '/(auth)/summary',
      params: {
        workoutId: workout.id,
        durationMs: String(Math.round(final.elapsedMs)),
        repsBySet: final.repsBySet.join(','),
      },
    });
  }, [workout.id]);

  const { state, start, pause, addReps, setReps, completeSet, skipRest, restart } = useSeriesSession({
    plan: workout,
    startNow,
    onComplete: handleComplete,
  });
  const { phase, reps, completedSets, isPaused } = state;
  const notStarted = phase === 'preparing' && isPaused && state.elapsedMs === 0;

  useKeepAwake(keepAwake && !isPaused);

  // Antes de começar, voltar sai direto
  const askToStop = useCallback(() => setConfirm('stop'), []);
  useBackHandler(!notStarted && phase !== 'completed', askToStop);

  const handleConfirm = () => {
    setConfirm(null);
    if (confirm === 'restart') {
      restart();
    } else {
      pause();
      router.dismissTo('/(tabs)');
    }
  };

  const phaseColor = PhaseConfig[phase].color;
  const phaseLabel = phase === 'working' ? 'Sua vez' : PhaseConfig[phase].label;

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView style={styles.container} behavior="padding">
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={askToStop}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Parar treino"
          >
            <Ionicons name="close" size={28} color={Colors.textPrimary} />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.workoutName} numberOfLines={1}>{workout.name}</Text>
            <Text style={styles.phaseLabel} accessibilityLiveRegion="polite">
              Série {state.currentSet} de {workout.sets}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.resetButton}
            onPress={() => setConfirm('restart')}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Reiniciar treino"
          >
            <Ionicons name="refresh" size={24} color={Colors.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* Progresso */}
        <View style={styles.progressSection}>
          <View style={styles.progressBarContainer}>
            <View
              style={[
                styles.progressBarFill,
                { width: `${(completedSets / workout.sets) * 100}%`, backgroundColor: phaseColor },
              ]}
            />
          </View>
          <Text style={styles.progressText}>
            {completedSets} de {workout.sets} séries concluídas
          </Text>
        </View>

        {/* Contador da série ou cronômetro */}
        <View style={styles.mainCard}>
          <Text style={[styles.cardLabel, { color: phaseColor }]}>{phaseLabel}</Text>
          {phase === 'working' ? (
            <RepCounter
              key={state.currentSet}
              value={reps}
              goal={workout.repsPerSet}
              max={MAX_REPS}
              onAdd={addReps}
              onChange={setReps}
            />
          ) : (
            <Text
              style={[styles.timerNumber, { color: phaseColor }]}
              accessibilityRole="timer"
              accessibilityLabel={`Tempo restante: ${formatTime(state.remainingMs)}`}
            >
              {formatTime(state.remainingMs)}
            </Text>
          )}
        </View>

        {/* Controles */}
        <View style={styles.controlsSection}>
          {phase === 'working' ? (
            <Button title="Concluir série" variant="large" onPress={completeSet} />
          ) : phase !== 'completed' && (
            <Button
              title={notStarted ? 'Começar' : isPaused ? 'Continuar' : 'Pausar'}
              variant="large"
              onPress={isPaused ? start : pause}
            />
          )}
          {phase === 'resting' && !isPaused && (
            <Button title="Pular descanso" variant="ghost" onPress={skipRest} />
          )}
        </View>
      </KeyboardAvoidingView>

      <ConfirmModal
        visible={confirm !== null}
        title={confirm === 'restart' ? 'Reiniciar treino' : 'Parar treino'}
        message="O progresso deste treino será perdido."
        confirmText={confirm === 'restart' ? 'Reiniciar' : 'Parar'}
        cancelText="Voltar ao treino"
        destructive
        onConfirm={handleConfirm}
        onCancel={() => setConfirm(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  backButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  workoutName: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
  },
  phaseLabel: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginTop: Spacing.xs,
  },
  resetButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressSection: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.lg,
    gap: Spacing.sm,
  },
  progressBarContainer: {
    height: 6,
    backgroundColor: Colors.backgroundSecondary,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  progressText: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  mainCard: {
    flex: 1,
    margin: Spacing.md,
    padding: Spacing.lg,
    backgroundColor: Colors.backgroundSecondary,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.lg,
  },
  cardLabel: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.semibold,
  },
  timerNumber: {
    fontSize: FontSize.massive,
    fontWeight: FontWeight.bold,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Rounded' : 'Roboto',
    textAlign: 'center',
  },
  controlsSection: {
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.xl,
    gap: Spacing.sm,
  },
});
