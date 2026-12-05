/**
 * Motor do timer - lógica pura baseada em timestamps.
 * Não usa setInterval acumulativo, apenas timestamps absolutos.
 */

import { Timeline, TimelineEvent, TimerState, WorkoutPhase } from '../types/timeline';
import { computeTimerState } from './computeTimerState';

export type TimerCallback = (state: TimerState) => void;
export type BeepCallback = (event: TimelineEvent) => void;
export type CompleteCallback = () => void;

export interface TimerEngineConfig {
  timeline: Timeline;
  onTick: TimerCallback;
  onBeep: BeepCallback;
  onComplete: CompleteCallback;
}

interface TimerEngineState {
  startTime: number;           // performance.now() quando iniciou
  pausedTime: number;          // tempo decorrido acumulado quando pausado
  isRunning: boolean;
  lastPlayedTimestamp: number; // último timestamp de bipe tocado
  animationFrameId: number | null;
  isCompleted: boolean;        // se o treino foi completado
  completedElapsedMs: number;  // tempo decorrido no momento da conclusão
}

function createInitialState(): TimerEngineState {
  return {
    startTime: 0,
    pausedTime: 0,
    isRunning: false,
    lastPlayedTimestamp: -1,
    animationFrameId: null,
    isCompleted: false,
    completedElapsedMs: 0,
  };
}

export class TimerEngine {
  private config: TimerEngineConfig;
  private state: TimerEngineState;

  constructor(config: TimerEngineConfig) {
    this.config = config;
    this.state = createInitialState();
  }

  /**
   * Inicia ou retoma o timer.
   */
  start(): void {
    if (this.state.isRunning) return;

    const now = performance.now();
    this.state.startTime = now - this.state.pausedTime;
    this.state.isRunning = true;
    this.tick();
  }

  /**
   * Pausa o timer - congela o tempo corretamente.
   * NÃO reseta lastPlayedTimestamp para evitar tocar bipes passados ao retomar.
   */
  pause(): void {
    if (!this.state.isRunning) return;

    // Capturar tempo decorrido ANTES de mudar isRunning
    const elapsed = this.getElapsedMs();
    this.state.isRunning = false;
    this.state.pausedTime = elapsed;
    // NÃO mexer em lastPlayedTimestamp - evita replay de bipes ao dar resume

    if (this.state.animationFrameId !== null) {
      cancelAnimationFrame(this.state.animationFrameId);
      this.state.animationFrameId = null;
    }

    this.emitState();
  }

  /**
   * Retoma do ponto exato onde parou.
   */
  resume(): void {
    this.start();
  }

  /**
   * Pula o descanso atual - avança para o próximo set_start ou workout_complete.
   */
  skipRest(): void {
    if (!this.state.isRunning) return;

    const elapsed = this.getElapsedMs();
    const { events } = this.config.timeline;

    // Encontrar próximo set_start ou workout_complete após o tempo atual
    let targetEvent: TimelineEvent | null = null;
    for (const event of events) {
      if (
        (event.type === 'set_start' || event.type === 'workout_complete') &&
        event.timestamp > elapsed
      ) {
        targetEvent = event;
        break;
      }
    }

    if (targetEvent) {
      // Ajustar tempo para pular direto para o evento alvo
      // IMPORTANTE: atualizar startTime também, pois getElapsedMs() usa performance.now() - startTime quando isRunning=true
      this.state.pausedTime = targetEvent.timestamp;
      this.state.startTime = performance.now() - this.state.pausedTime;
      // Fix race condition: set lastPlayedTimestamp to just before targetEvent
      // so that beeps AT the target timestamp (e.g., set_start_beep) will play,
      // but beeps before it won't replay.
      this.state.lastPlayedTimestamp = targetEvent.timestamp - 1;
      this.emitState();
    }
  }

  /**
   * Encerra o treino antes do tempo.
   * @param preserveElapsed - Se true, mantém o tempo decorrido (usado na conclusão)
   */
  stop(preserveElapsed = false): void {
    const elapsed = this.getElapsedMs();
    this.state.isRunning = false;
    if (!preserveElapsed) {
      this.state.pausedTime = 0;
    } else {
      this.state.pausedTime = elapsed;
    }
    this.state.lastPlayedTimestamp = -1;

    if (this.state.animationFrameId !== null) {
      cancelAnimationFrame(this.state.animationFrameId);
      this.state.animationFrameId = null;
    }
  }

  /**
   * Reinicia completamente o timer.
   */
  reset(): void {
    this.stop(false);
    this.state = createInitialState();
    this.emitState();
  }

  /**
   * Obtém o tempo decorrido em ms.
   */
  getElapsedMs(): number {
    if (this.state.isCompleted) {
      return this.state.completedElapsedMs;
    }
    if (!this.state.isRunning) {
      return this.state.pausedTime;
    }
    return performance.now() - this.state.startTime;
  }

  /**
   * Obtém o estado atual.
   */
  getState(): TimerState {
    const elapsed = this.getElapsedMs();
    return computeTimerState(this.config.timeline, elapsed, !this.state.isRunning);
  }

  /**
   * Verifica se está rodando.
   */
  isRunning(): boolean {
    return this.state.isRunning;
  }

  /**
   * Loop principal - chamado via requestAnimationFrame.
   * Verifica bipes e emite estado a cada frame.
   */
  private tick = (): void => {
    if (!this.state.isRunning) {
      return;
    }

    const elapsed = this.getElapsedMs();

    // Verificar bipes a tocar
    this.checkAndPlayBeeps(elapsed);

    // Emitir estado para UI
    this.emitState();

    // Verificar fim do treino
    if (elapsed >= this.config.timeline.totalDuration) {
      this.handleComplete();
      return;
    }

    // Próximo frame
    this.state.animationFrameId = requestAnimationFrame(this.tick);
  };

  /**
   * Verifica e toca bipes que devem acontecer agora.
   * Lógica robusta: toca TODOS os bipes cujo timestamp já passou (com tolerância)
   * e que ainda não foram tocados. Permite catch-up se o frame atrasar.
   * Importante: processa em lote para tocar múltiplos bipes no mesmo timestamp (ex: set_start + rep_beep).
   */
  private checkAndPlayBeeps(elapsedMs: number): void {
    const { events } = this.config.timeline;
    const tolerance = 200; // aumentado para 200ms - mais margem para catch-up no device

    const beepEventTypes = new Set([
      'prep_beep',
      'set_start_beep',
      'rep_beep',
      'set_end_beep',
      'set_end',
      'rest_beep',
      'workout_complete',
    ]);

    // Coletar todos os bipes que devem tocar neste frame
    const toPlay: TimelineEvent[] = [];
    let maxPlayedTimestamp = this.state.lastPlayedTimestamp;

    for (const event of events) {
      if (!beepEventTypes.has(event.type)) continue;

      const shouldPlay =
        event.timestamp > this.state.lastPlayedTimestamp &&
        event.timestamp <= elapsedMs + tolerance;

      if (shouldPlay) {
        toPlay.push(event);
        if (event.timestamp > maxPlayedTimestamp) {
          maxPlayedTimestamp = event.timestamp;
        }
      }
    }

    // Tocar todos os bipes coletados
    for (const event of toPlay) {
      this.config.onBeep(event);
    }

    // Atualizar lastPlayedTimestamp apenas uma vez (para o maior timestamp tocado)
    if (toPlay.length > 0) {
      this.state.lastPlayedTimestamp = maxPlayedTimestamp;
    }
  }

  /**
   * Emite estado atual para a UI.
   */
  private emitState(): void {
    const elapsed = this.getElapsedMs();
    const state = computeTimerState(this.config.timeline, elapsed, !this.state.isRunning);
    this.config.onTick(state);
  }

  /**
   * Trata conclusão do treino.
   */
  private handleComplete(): void {
    const elapsed = this.getElapsedMs();
    this.state.isCompleted = true;
    this.state.completedElapsedMs = elapsed;
    this.stop(true); // preserve elapsed time
    this.config.onComplete();
  }
}