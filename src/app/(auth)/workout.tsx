/**
 * Tela de treino ativo: timer gigante, fase atual, progresso, controles.
 */

import React, { useEffect, useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Platform,
  AccessibilityInfo,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useTimer } from '../../hooks/useTimer';
import { useBackHandler } from '../../hooks/useBackHandler';
import { useKeepAwake } from '../../hooks/useKeepAwake';
import { useSettings } from '../../hooks/useSettings';
import { useGetWorkout } from '../../context/WorkoutContext';
import { calculateTotalDuration, Workout } from '../../types/workout';
import { Button } from '../../components/Button';
import { ConfirmModal } from '../../components/ConfirmModal';
import { Colors, Spacing, BorderRadius, FontSize, FontWeight, PhaseConfig } from '../../constants/theme';
import { formatTime, formatDuration } from '../../utils/format';

export default function ActiveWorkoutScreen() {
  const { workoutId, start: startParam } = useLocalSearchParams<{ workoutId?: string; start?: string }>();
  const getWorkout = useGetWorkout();
  const { keepAwake } = useSettings();
  const [showStopConfirm, setShowStopConfirm] = useState(false);

  const workout = useMemo(() => {
    if (!workoutId) return null;
    return getWorkout(workoutId);
  }, [workoutId, getWorkout]);

  const isManualReps = workout?.exerciseType === 'manual-reps';

  // Redirecionar para workout-manual se for exercício de contador manual
  useEffect(() => {
    if (isManualReps) {
      router.replace({
        pathname: '/(auth)/workout-manual',
        params: { workoutId: workoutId || '' },
      });
    }
  }, [isManualReps, workoutId, router]);

  const handleComplete = useCallback(() => {
    // Se o treino acabar com a pergunta aberta, ela não pode cobrir o resumo
    setShowStopConfirm(false);
    router.push({
      pathname: '/(auth)/summary',
      params: { workoutId: workoutId || '' },
    });
  }, [workoutId]);

  // Para manual-reps, passamos um workout dummy para o useTimer (não será usado)
  const timerWorkout = useMemo<Workout>(() => workout && !isManualReps ? workout : {
    id: '',
    name: '',
    exerciseType: 'pushup',
    sets: 1,
    repsPerSet: 1,
    top: 1,
    restSeconds: 10,
    prepSeconds: 10,
    createdAt: 0,
    updatedAt: 0,
  }, [workout, isManualReps]);

  const {
    state,
    isRunning,
    start,
    pause,
    resume,
    skipRest,
    stop,
  } = useTimer({
    workout: timerWorkout,
    startNow: startParam === '1',
    onComplete: handleComplete,
  });

  useKeepAwake(keepAwake && isRunning && state.phase !== 'completed');

  // Navegar de volta se não houver treino
  useEffect(() => {
    if (!workout) {
      router.back();
    }
  }, [workout]);

  // Handlers - DEVEM vir antes do early return para satisfazer regras de hooks
  const handleStart = useCallback(() => {
    if (state.phase === 'preparing' && state.isPaused) {
      start();
    } else if (state.isPaused) {
      resume();
    } else {
      start();
    }
  }, [state.phase, state.isPaused, start, resume]);

  const handlePause = useCallback(() => {
    pause();
  }, [pause]);

  const handleStop = useCallback(() => {
    setShowStopConfirm(true);
  }, []);

  // Antes de começar e depois de concluir, voltar sai direto
  const inProgress = state.phase !== 'completed' && (isRunning || state.overallProgress > 0);
  useBackHandler(inProgress, handleStop);

  const handleStopConfirm = useCallback(() => {
    stop();
    setShowStopConfirm(false);
    // Delay maior para garantir que a animação do modal termine antes de navegar (evita flash branco)
    setTimeout(() => {
      // Volta à lista que já está aberta, sem empilhar outra
      router.dismissTo('/(tabs)');
    }, 300);
  }, [stop, router]);

  const handleStopCancel = useCallback(() => {
    setShowStopConfirm(false);
  }, []);

  const handleSkipRest = useCallback(() => {
    skipRest();
  }, [skipRest]);

  // Announce phase changes for accessibility
  useEffect(() => {
    if (state.phase !== 'preparing' && !state.isPaused) {
      AccessibilityInfo.announceForAccessibility(
        `${PhaseConfig[state.phase].label}, série ${state.currentSet} de ${state.totalSets}`
      );
    }
  }, [state.phase, state.currentSet, state.isPaused, state.totalSets]);

  // Não renderizar se for manual-reps (já redirecionou) ou não houver treino
  if (!workout || isManualReps) {
    return null;
  }

  const phaseInfo = PhaseConfig[state.phase];
  const isWorkPhase = state.phase === 'working';
  const isRestPhase = state.phase === 'resting';
  const isPreparing = state.phase === 'preparing';
  const isCompleted = state.phase === 'completed';
  const showSkipRest = isRestPhase && !state.isPaused;

  // Calcular progresso da série atual
  const setProgress = state.currentSet / state.totalSets;
  const overallProgress = state.overallProgress;

  return (
    <SafeAreaView style={styles.container}>
      {/* Header com info do treino */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={handleStop}
          activeOpacity={0.7}
          accessibilityLabel="Parar treino"
          accessibilityHint="Toque duas vezes para confirmar parada do treino"
          accessibilityRole="button"
        >
          <Ionicons name="close" size={28} color={Colors.textPrimary} importantForAccessibility="no" />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.workoutName}>{workout.name}</Text>
          <Text style={styles.setIndicator} accessibilityLiveRegion="polite">
            Série {state.currentSet} de {state.totalSets}
          </Text>
        </View>
        <View style={styles.headerSpacer} />
      </View>

      {/* Progresso geral */}
      <View style={styles.progressContainer} accessibilityLabel={`Progresso geral: ${Math.round(overallProgress * 100)}%`} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(overallProgress * 100) }}>
        <View style={styles.progressBarBg} importantForAccessibility="no">
          <View
            style={[
              styles.progressBarFill,
              { width: `${overallProgress * 100}%`, backgroundColor: phaseInfo.color },
            ]}
          />
        </View>
        <View style={styles.progressLabels}>
          <Text style={styles.progressLabel}>Progresso geral</Text>
          <Text style={styles.progressLabel}>{Math.round(overallProgress * 100)}%</Text>
        </View>
      </View>

      {/* Timer principal - GIGANTE */}
      <View style={styles.timerContainer}>
        <View style={[styles.phaseIndicator, { backgroundColor: phaseInfo.color }]}>
          <Ionicons name={phaseInfo.icon as any} size={28} color="#000000" />
          <Text style={styles.phaseLabel}>{phaseInfo.label}</Text>
        </View>

        <Text
          style={[
            styles.timerText,
            { color: phaseInfo.color },
            isWorkPhase && styles.timerTextWork,
            isRestPhase && styles.timerTextRest,
            isPreparing && styles.timerTextPrep,
          ]}
          accessibilityLabel={`Tempo restante: ${formatTime(state.timeRemainingInPhase)}`}
          accessibilityLiveRegion="polite"
          accessibilityRole="timer"
        >
          {formatTime(state.timeRemainingInPhase)}
        </Text>

        {isWorkPhase && (
          <Text style={styles.repCounter}>
            Rep {state.currentRep} / {state.totalReps}
          </Text>
        )}

        {isPreparing && (
          <Text style={styles.prepHint}>Prepare-se para começar!</Text>
        )}

        {isRestPhase && (
          <Text style={styles.restHint}>Descanse, a próxima série vem aí</Text>
        )}
      </View>

      {/* Controles principais */}
      <View style={styles.controlsContainer}>
        {!isRunning && !isCompleted && (
          <Button
            title={isPreparing ? 'Começar' : 'Continuar'}
            variant="large"
            onPress={handleStart}
            style={styles.mainButton}
            accessibilityLabel={isPreparing ? 'Iniciar treino' : 'Continuar treino'}
            accessibilityHint={isPreparing ? 'Toque duas vezes para começar a preparação' : 'Toque duas vezes para retomar o treino'}
          />
        )}

        {isRunning && !isCompleted && (
          <View style={styles.runningControls}>
            <Button
              title="Pausar"
              variant="secondary"
              onPress={handlePause}
              style={styles.pauseButton}
              accessibilityLabel="Pausar treino"
              accessibilityHint="Toque duas vezes para pausar o cronômetro"
            />
            {showSkipRest && (
              <Button
                title="Pular descanso"
                variant="ghost"
                onPress={handleSkipRest}
                style={styles.skipButton}
                accessibilityLabel="Pular descanso"
                accessibilityHint="Toque duas vezes para pular o período de descanso e iniciar a próxima série"
              />
            )}
          </View>
        )}

        {isCompleted && (
          <View style={styles.completedControls} accessibilityLiveRegion="polite">
            <Ionicons name="checkmark-circle" size={64} color={Colors.success} importantForAccessibility="no" />
            <Text style={styles.completedText}>Treino concluído!</Text>
            <Text style={styles.completedSubtext}>
              {formatDuration(calculateTotalDuration(workout) * 1000)}
            </Text>
            <Button
              title="Ver resumo"
              variant="large"
              onPress={() => router.push({
                pathname: '/(auth)/summary',
                params: { workoutId: workoutId || '' },
              })}
              style={styles.mainButton}
              accessibilityLabel="Ver resumo do treino"
              accessibilityHint="Toque duas vezes para ver as estatísticas detalhadas"
            />
          </View>
        )}
      </View>

      {/* Indicador de séries (dots) */}
      <View style={styles.setsIndicator} importantForAccessibility="no-hide-descendants" accessibilityLabel={`Série ${state.currentSet} de ${workout.sets}`}>
        {Array.from({ length: workout.sets }, (_, i) => (
          <View
            key={i}
            style={[
              styles.setDot,
              i + 1 < state.currentSet && styles.setDotDone,
              i + 1 === state.currentSet && styles.setDotCurrent,
              i + 1 > state.currentSet && styles.setDotPending,
            ]}
            accessibilityLabel={i + 1 < state.currentSet ? `Série ${i + 1} concluída` : i + 1 === state.currentSet ? `Série ${i + 1} atual` : `Série ${i + 1} pendente`}
            accessibilityRole="image"
            importantForAccessibility="yes"
          />
        ))}
      </View>

      {/* Modal de confirmação para parar treino */}
      <ConfirmModal
        visible={showStopConfirm}
        title="Parar treino"
        message="Tem certeza que deseja parar? O progresso será perdido."
        confirmText="Parar"
        cancelText="Continuar"
        destructive
        onConfirm={handleStopConfirm}
        onCancel={handleStopCancel}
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
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
    height: 70,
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
  setIndicator: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginTop: Spacing.xs,
  },
  headerSpacer: {
    width: 44,
  },
  progressContainer: {
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.md,
    gap: Spacing.xs,
  },
  progressBarBg: {
    height: 6,
    backgroundColor: Colors.backgroundTertiary,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  progressLabel: {
    fontSize: FontSize.xs,
    color: Colors.textMuted,
  },
  timerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
    gap: Spacing.md,
  },
  phaseIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.xl,
  },
  phaseLabel: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
    color: '#000000',
  },
  timerText: {
    fontSize: FontSize.massive,
    fontWeight: FontWeight.bold,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Rounded' : 'Roboto',
    lineHeight: FontSize.massive + 10,
    textAlign: 'center',
    includeFontPadding: false,
  },
  timerTextWork: {
    textShadowColor: '#FF6B6B',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 20,
  },
  timerTextRest: {
    textShadowColor: '#45B7D1',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 20,
  },
  timerTextPrep: {
    textShadowColor: '#4ECDC4',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 20,
  },
  repCounter: {
    fontSize: FontSize.xl,
    fontWeight: FontWeight.medium,
    color: Colors.textSecondary,
  },
  prepHint: {
    fontSize: FontSize.md,
    color: Colors.textMuted,
    marginTop: Spacing.sm,
  },
  restHint: {
    fontSize: FontSize.md,
    color: Colors.textMuted,
    marginTop: Spacing.sm,
  },
  controlsContainer: {
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.xl,
    gap: Spacing.md,
    width: '100%',
  },
  mainButton: {
    width: '100%',
  },
  runningControls: {
    flexDirection: 'row',
    gap: Spacing.md,
    width: '100%',
  },
  pauseButton: {
    flex: 1,
  },
  skipButton: {
    flex: 1,
  },
  completedControls: {
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.xl,
  },
  completedText: {
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
  },
  completedSubtext: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
  },
  setsIndicator: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingBottom: Spacing.lg,
  },
  setDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.backgroundTertiary,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  setDotDone: {
    backgroundColor: Colors.success,
    borderColor: Colors.success,
  },
  setDotCurrent: {
    backgroundColor: Colors.accent,
    borderColor: Colors.accent,
    transform: [{ scale: 1.2 }],
  },
  setDotPending: {
    opacity: 0.4,
  },
});