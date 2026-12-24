/**
 * Hook para gerenciar o timer de treino.
 * Encapsula o TimerEngine e gerencia ciclo de vida.
 */

import { useEffect, useRef, useState, useCallback } from 'react';
import { TimerEngine, TimerEngineConfig } from '../utils/timerEngine';
import { Timeline, TimelineEvent, TimerState } from '../types/timeline';
import { soundManager, getSoundTypeForEvent, triggerHaptic } from '../utils/audio';
import { ImpactFeedbackStyle } from 'expo-haptics';
import { Workout } from '../types/workout';
import { generateTimeline } from '../types/timeline';
import { useSettings } from './useSettings';

interface UseTimerOptions {
  workout: Workout;
  /** Começa sozinho, mesmo com o ajuste "Início automático" desligado. */
  startNow?: boolean;
  onComplete?: () => void;
}

interface UseTimerReturn {
  state: TimerState;
  isRunning: boolean;
  start: () => void;
  pause: () => void;
  resume: () => void;
  skipRest: () => void;
  stop: () => void;
  reset: () => void;
}

export function useTimer({ workout, startNow = false, onComplete }: UseTimerOptions): UseTimerReturn {
  const { sounds: soundsEnabled, haptics: hapticsEnabled, autoStart } = useSettings();

  // Use refs for settings to avoid recreating engine when settings load
  const soundsEnabledRef = useRef(soundsEnabled);
  const hapticsEnabledRef = useRef(hapticsEnabled);

  useEffect(() => {
    soundsEnabledRef.current = soundsEnabled;
  }, [soundsEnabled]);

  useEffect(() => {
    hapticsEnabledRef.current = hapticsEnabled;
  }, [hapticsEnabled]);

  const [state, setState] = useState<TimerState>({
    phase: 'preparing',
    currentSet: 1,
    totalSets: workout.sets,
    currentRep: 0,
    totalReps: workout.repsPerSet,
    timeRemainingInPhase: workout.prepSeconds * 1000,
    overallProgress: 0,
    isPaused: true,
  });

  const [isRunning, setIsRunning] = useState(false);
  const engineRef = useRef<TimerEngine | null>(null);
  const timelineRef = useRef<Timeline | null>(null);

  // Inicializar timeline e engine - only depends on workout and onComplete
  useEffect(() => {
    timelineRef.current = generateTimeline(workout);

    engineRef.current = new TimerEngine({
      timeline: timelineRef.current,
      onTick: (newState) => {
        setState(newState);
        setIsRunning(!newState.isPaused);
      },
      onBeep: async (event: TimelineEvent) => {
        const soundType = getSoundTypeForEvent(event.type);

        // Tocar som apenas se habilitado (using refs to avoid stale closures)
        if (soundsEnabledRef.current) {
          await soundManager.play(soundType);
        }

        // Feedback háptico apenas se habilitado
        if (hapticsEnabledRef.current) {
          if (event.type === 'rep_beep' || event.type === 'prep_beep' || event.type === 'rest_beep') {
            await triggerHaptic(ImpactFeedbackStyle.Light);
          } else if (event.type === 'set_end' || event.type === 'workout_complete') {
            await triggerHaptic(ImpactFeedbackStyle.Medium);
          }
        }
      },
      onComplete: () => {
        onComplete?.();
      },
    });

    return () => {
      engineRef.current?.stop();
      soundManager.unloadAll();
    };
  }, [workout, onComplete]);

  // Início automático: só uma vez, para não desfazer uma pausa na preparação
  const shouldStart = startNow || autoStart;
  const autoStartedRef = useRef(false);
  useEffect(() => {
    if (!shouldStart || autoStartedRef.current) return;
    autoStartedRef.current = true;
    engineRef.current?.start();
  }, [shouldStart]);

  const start = useCallback(() => {
    engineRef.current?.start();
  }, []);

  const pause = useCallback(() => {
    engineRef.current?.pause();
  }, []);

  const resume = useCallback(() => {
    engineRef.current?.resume();
  }, []);

  const skipRest = useCallback(() => {
    engineRef.current?.skipRest();
  }, []);

  const stop = useCallback(() => {
    engineRef.current?.stop();
  }, []);

  const reset = useCallback(() => {
    engineRef.current?.reset();
  }, []);

  return {
    state,
    isRunning,
    start,
    pause,
    resume,
    skipRest,
    stop,
    reset,
  };
}