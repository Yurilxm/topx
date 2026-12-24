/**
 * Liga a sessão de séries livres ao relógio, aos sons e à vibração.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { ImpactFeedbackStyle } from 'expo-haptics';
import { useSettings } from './useSettings';
import { soundManager, SoundType, triggerHaptic } from '../utils/audio';
import {
  createSeriesState,
  getSeriesCue,
  SeriesAction,
  SeriesCue,
  SeriesPlan,
  seriesReducer,
  SeriesState,
} from '../utils/seriesSession';

const TICK_MS = 200;

const CUE_SOUND: Record<SeriesCue, SoundType> = {
  prep: 'prep',
  rest: 'rest',
  setStart: 'rep',
  setEnd: 'setEnd',
  complete: 'complete',
};

interface UseSeriesSessionOptions {
  plan: SeriesPlan;
  /** Começa sozinho, mesmo com o ajuste "Início automático" desligado. */
  startNow?: boolean;
  onComplete: (state: SeriesState) => void;
}

export function useSeriesSession({ plan, startNow = false, onComplete }: UseSeriesSessionOptions) {
  const { sounds, haptics, autoStart } = useSettings();
  const shouldStart = startNow || autoStart;
  const [state, setState] = useState(() => createSeriesState(plan));
  // O estado vigente fica na ref: toques e ticks no mesmo quadro não se perdem
  const stateRef = useRef(state);
  const latest = useRef({ plan, onComplete, sounds, haptics });

  useEffect(() => {
    latest.current = { plan, onComplete, sounds, haptics };
  });

  const dispatch = useCallback((action: SeriesAction) => {
    const previous = stateRef.current;
    const next = seriesReducer(latest.current.plan, previous, action);
    if (next === previous) return;
    stateRef.current = next;
    setState(next);

    const cue = getSeriesCue(previous, next);
    if (cue) {
      if (latest.current.sounds) void soundManager.play(CUE_SOUND[cue]);
      if (latest.current.haptics) {
        const strong = cue === 'setEnd' || cue === 'complete';
        void triggerHaptic(strong ? ImpactFeedbackStyle.Medium : ImpactFeedbackStyle.Light);
      }
    }
    if (cue === 'complete') latest.current.onComplete(next);
  }, []);

  const isTicking = !state.isPaused && state.phase !== 'completed';
  useEffect(() => {
    if (!isTicking) return;
    const id = setInterval(() => dispatch({ type: 'tick', now: Date.now() }), TICK_MS);
    return () => clearInterval(id);
  }, [isTicking, dispatch]);

  // Início automático: só uma vez, para não desfazer uma pausa
  const autoStarted = useRef(false);
  useEffect(() => {
    if (!shouldStart || autoStarted.current) return;
    autoStarted.current = true;
    dispatch({ type: 'start', now: Date.now() });
  }, [shouldStart, dispatch]);

  useEffect(() => () => {
    // Ao concluir, a tela fecha na hora e o som final ainda está tocando
    if (stateRef.current.phase !== 'completed') void soundManager.unloadAll();
  }, []);

  return {
    state,
    start: useCallback(() => dispatch({ type: 'start', now: Date.now() }), [dispatch]),
    pause: useCallback(() => dispatch({ type: 'pause', now: Date.now() }), [dispatch]),
    addReps: useCallback((delta: number) => dispatch({ type: 'addReps', delta }), [dispatch]),
    setReps: useCallback((reps: number) => dispatch({ type: 'setReps', reps }), [dispatch]),
    completeSet: useCallback(() => dispatch({ type: 'completeSet', now: Date.now() }), [dispatch]),
    skipRest: useCallback(() => dispatch({ type: 'skipRest', now: Date.now() }), [dispatch]),
    restart: useCallback(() => dispatch({ type: 'restart' }), [dispatch]),
  };
}
