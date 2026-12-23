/**
 * Tela de treino para exercícios com contador manual (abdominal, barra, agachamento, etc.).
 * Fluxo: Preparação → Série (contador manual) → Descanso (timer automático) → Próxima série → Fim
 */

import React, { useEffect, useCallback, useState, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Platform,
  Alert,
  Vibration,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useWorkouts, useGetWorkout } from '../../context/WorkoutContext';
import { TimerEngine } from '../../utils/timerEngine';
import { generateTimeline } from '../../types/timeline';
import { Workout } from '../../types/workout';
import { Button } from '../../components/Button';
import { Colors, Spacing, BorderRadius, FontSize, FontWeight } from '../../constants/theme';
import { useKeepAwake } from '../../hooks/useKeepAwake';
import { useSettings } from '../../hooks/useSettings';

interface WorkoutManualScreenParams {
  workoutId?: string;
}

export default function WorkoutManualScreen() {
  const { workoutId } = useLocalSearchParams<WorkoutManualScreenParams>();
  const { workouts } = useWorkouts();
  const getWorkout = useGetWorkout();
  const { haptics, sounds } = useSettings();

  // Manter tela acordada
  useKeepAwake();

  const workout = workoutId ? getWorkout(workoutId) : workouts[0];

  // Se não for manual-reps, não renderiza nada (mas hooks já foram chamados)
  const isManualReps = workout?.exerciseType === 'manual-reps';
  const timeline = useMemo(() => isManualReps ? generateTimeline(workout!) : null, [workout, isManualReps]);

  // Estado do timer engine - usar ref para config mutável
  const timerEngineRef = useRef<TimerEngine | null>(null);
  const timerEngineConfigRef = useRef({
    onTick: () => {},
    onBeep: () => {},
    onComplete: () => {},
  });

  // Inicializar timerEngine apenas uma vez
  useEffect(() => {
    if (!timerEngineRef.current && timeline) {
      timerEngineRef.current = new TimerEngine({
        timeline,
        onTick: timerEngineConfigRef.current.onTick,
        onBeep: timerEngineConfigRef.current.onBeep,
        onComplete: timerEngineConfigRef.current.onComplete,
      });
    }
    return () => {
      timerEngineRef.current?.reset();
      timerEngineRef.current = null;
    };
  }, [timeline]);

  // Estado local
  const [currentReps, setCurrentReps] = useState(0);
  const [phase, setPhase] = useState<'preparing' | 'working' | 'resting' | 'completed'>('preparing');
  const [timeRemaining, setTimeRemaining] = useState(timeline?.prepDuration || 0);
  const [isPaused, setIsPaused] = useState(true);
  const [currentSet, setCurrentSet] = useState(1);
  const [completedSets, setCompletedSets] = useState(0);

  // Callback para tick do timer
  const handleTick = useCallback((state: any) => {
    setPhase(state.phase);
    setTimeRemaining(state.timeRemainingInPhase);
    setIsPaused(state.isPaused);
    setCurrentSet(state.currentSet);
  }, []);

  // Callback para bipes
  const handleBeep = useCallback((event: any) => {
    if (sounds && haptics) {
      Vibration.vibrate(50);
    }
  }, [haptics, sounds]);

  // Callback para conclusão
  const handleComplete = useCallback(() => {
    setPhase('completed');
    setIsPaused(true);
    // Navegar para Summary
    router.replace({
      pathname: '/(auth)/summary',
      params: { workoutId: workout?.id || '' },
    });
  }, [router, workout?.id]);

  // Atualizar callbacks do timerEngine via ref
  useEffect(() => {
    timerEngineConfigRef.current.onTick = handleTick;
    timerEngineConfigRef.current.onBeep = handleBeep;
    timerEngineConfigRef.current.onComplete = handleComplete;
  }, [handleTick, handleBeep, handleComplete]);

  // Iniciar timer automaticamente na montagem
  useEffect(() => {
    if (timerEngineRef.current) {
      timerEngineRef.current.start();
      setIsPaused(false);
      return () => timerEngineRef.current?.reset();
    }
  }, []);

  // Sincronizar estado inicial
  useEffect(() => {
    if (timerEngineRef.current) {
      const state = timerEngineRef.current.getState();
      setPhase(state.phase);
      setTimeRemaining(state.timeRemainingInPhase);
      setIsPaused(state.isPaused);
      setCurrentSet(state.currentSet);
    }
  }, []);

  // Formatar tempo mm:ss
  const formatTime = (ms: number) => {
    const totalSeconds = Math.ceil(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  // Handlers
  const handleIncrementReps = () => {
    if (phase === 'working' && currentReps < (workout?.repsPerSet || 0)) {
      setCurrentReps(prev => prev + 1);
      if (haptics) Vibration.vibrate(10);
    }
  };

  const handleDecrementReps = () => {
    if (phase === 'working' && currentReps > 0) {
      setCurrentReps(prev => prev - 1);
      if (haptics) Vibration.vibrate(10);
    }
  };

  const handleCompleteSet = () => {
    if (phase === 'working' && currentReps >= (workout?.repsPerSet || 0)) {
      setCompletedSets(prev => prev + 1);
      setCurrentReps(0);
      // Timer engine já vai para fase de descanso automaticamente
      // Skip rest se for a última série
      if ((completedSets + 1) >= (workout?.sets || 0)) {
        timerEngineRef.current?.skipRest();
      }
    }
  };

  const handlePauseResume = () => {
    if (isPaused) {
      timerEngineRef.current?.resume();
      setIsPaused(false);
    } else {
      timerEngineRef.current?.pause();
      setIsPaused(true);
    }
  };

  const handleReset = () => {
    Alert.alert('Reiniciar treino?', 'Todo o progresso será perdido.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Reiniciar', style: 'destructive', onPress: () => {
        timerEngineRef.current?.reset();
        setCurrentReps(0);
        setCompletedSets(0);
        setCurrentSet(1);
        setPhase('preparing');
        setTimeRemaining(timeline?.prepDuration || 0);
        setIsPaused(true);
      }},
    ]);
  };

  const handleSkipRest = () => {
    if (phase === 'resting') {
      timerEngineRef.current?.skipRest();
    }
  };

  // Labels de fase
  const phaseLabels = useMemo(() => ({
    preparing: 'Preparando',
    working: `Série ${currentSet} de ${workout?.sets || 1}`,
    resting: 'Descanso',
    completed: 'Concluído',
  }), [currentSet, workout?.sets]);

  const phaseColors = useMemo(() => ({
    preparing: Colors.accent,
    working: Colors.success,
    resting: Colors.warning,
    completed: Colors.accent,
  }), []);

  const currentPhaseLabel = phaseLabels[phase];
  const currentPhaseColor = phaseColors[phase];

  // Progresso geral
  const overallProgress = workout?.sets ? completedSets / workout.sets : 0;

  // Render condicional - não retorna null antes dos hooks
  if (!isManualReps || !workout) {
    return null;
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          activeOpacity={0.7}
          accessibilityLabel="Voltar"
        >
          <Ionicons name="chevron-back" size={28} color={Colors.textPrimary} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.workoutName}>{workout.name}</Text>
          <Text style={styles.phaseLabel} accessibilityLiveRegion="polite">
            {currentPhaseLabel}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.resetButton}
          onPress={handleReset}
          activeOpacity={0.7}
          accessibilityLabel="Reiniciar treino"
          accessibilityHint="Toque duas vezes para reiniciar"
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
              { width: `${overallProgress * 100}%`, backgroundColor: currentPhaseColor },
            ]}
          />
        </View>
        <Text style={styles.progressText}>
          {completedSets} de {workout.sets} séries concluídas
        </Text>
      </View>

      {/* Timer/Contador principal */}
      <View style={styles.mainCard}>
        {phase === 'working' ? (
          // Modo contador manual
          <View style={styles.counterSection}>
            <Text style={styles.counterLabel}>Repetições</Text>
            <View style={styles.counterDisplay}>
              <TouchableOpacity
                style={styles.counterButton}
                onPress={handleDecrementReps}
                activeOpacity={0.7}
                disabled={currentReps <= 0}
                accessibilityLabel="Diminuir repetições"
                accessibilityHint="Toque duas vezes para decrementar"
                accessibilityState={{ disabled: currentReps <= 0 }}
              >
                <Text style={[
                  styles.counterButtonText,
                  currentReps <= 0 && styles.counterButtonTextDisabled,
                ]}>−</Text>
              </TouchableOpacity>
              <Text
                style={[
                  styles.counterNumber,
                  currentReps >= (workout.repsPerSet || 0) && styles.counterNumberComplete,
                ]}
                accessibilityLabel={`${currentReps} de ${workout.repsPerSet} repetições`}
                accessibilityRole="progressbar"
                accessibilityValue={{ min: 0, max: workout.repsPerSet, now: currentReps }}
              >
                {currentReps} / {workout.repsPerSet}
              </Text>
              <TouchableOpacity
                style={styles.counterButton}
                onPress={handleIncrementReps}
                activeOpacity={0.7}
                disabled={currentReps >= (workout.repsPerSet || 0)}
                accessibilityLabel="Aumentar repetições"
                accessibilityHint="Toque duas vezes para incrementar"
                accessibilityState={{ disabled: currentReps >= (workout.repsPerSet || 0) }}
              >
                <Text style={[
                  styles.counterButtonText,
                  currentReps >= (workout.repsPerSet || 0) && styles.counterButtonTextDisabled,
                ]}>+</Text>
              </TouchableOpacity>
            </View>
            {currentReps >= (workout.repsPerSet || 0) && (
              <Button
                title="Completei a série"
                variant="large"
                onPress={handleCompleteSet}
                style={styles.completeButton}
                accessibilityLabel="Finalizar série e iniciar descanso"
                accessibilityHint="Toque duas vezes para completar a série"
              />
            )}
          </View>
        ) : (
          // Timer automático (preparação, descanso, concluído)
          <View style={styles.timerSection}>
            <Text style={styles.timerLabel}>{currentPhaseLabel}</Text>
            <Text
              style={[
                styles.timerNumber,
                { color: currentPhaseColor },
              ]}
              accessibilityLabel={`Tempo restante: ${formatTime(timeRemaining)}`}
              accessibilityLiveRegion="polite"
            >
              {formatTime(timeRemaining)}
            </Text>
            {phase === 'resting' && (
              <Button
                title="Pular descanso"
                variant="ghost"
                onPress={handleSkipRest}
                style={styles.skipButton}
                accessibilityLabel="Pular descanso e ir para próxima série"
              />
            )}
          </View>
        )}
      </View>

      {/* Controles de pausa/play */}
      <View style={styles.controlsSection}>
        <Button
          title={isPaused ? 'Continuar' : 'Pausar'}
          variant="large"
          onPress={handlePauseResume}
          style={styles.playPauseButton}
          accessibilityLabel={isPaused ? 'Continuar treino' : 'Pausar treino'}
        />
      </View>

      {/* Info do treino */}
      <View style={styles.infoSection}>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Descanso</Text>
          <Text style={styles.infoValue}>{workout.restSeconds}s</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Preparação</Text>
          <Text style={styles.infoValue}>{workout.prepSeconds}s</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Target por série</Text>
          <Text style={styles.infoValue}>{workout.repsPerSet} reps</Text>
        </View>
      </View>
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
    padding: Spacing.xl,
    backgroundColor: Colors.backgroundSecondary,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.xl,
  },
  counterSection: {
    alignItems: 'center',
    gap: Spacing.lg,
    width: '100%',
  },
  counterLabel: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.medium,
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  counterDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xl,
  },
  counterButton: {
    width: 64,
    height: 64,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.background,
    borderWidth: 2,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterButtonText: {
    fontSize: FontSize.xxl,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
  },
  counterButtonTextDisabled: {
    color: Colors.textSecondary,
  },
  counterNumber: {
    fontSize: FontSize.xxxl,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
    minWidth: 120,
    textAlign: 'center',
  },
  counterNumberComplete: {
    color: Colors.success,
  },
  completeButton: {
    marginTop: Spacing.md,
  },
  timerSection: {
    alignItems: 'center',
    gap: Spacing.lg,
  },
  timerLabel: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.medium,
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  timerNumber: {
    fontSize: FontSize.xxxxl,
    fontWeight: FontWeight.bold,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  skipButton: {
    marginTop: Spacing.md,
  },
  controlsSection: {
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.lg,
  },
  playPauseButton: {
    marginBottom: Spacing.md,
  },
  infoSection: {
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.xl,
    gap: Spacing.sm,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: Spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  infoLabel: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
  },
  infoValue: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
    color: Colors.textPrimary,
  },
});