/**
 * Utilitários de áudio para o TopX.
 * Gera sons programaticamente (sem arquivos externos) e gerencia playback.
 * Usa a nova API do expo-audio (SDK 58+).
 */

import { createAudioPlayer, setAudioModeAsync, AudioPlayer, AudioMode, AudioPlayerOptions, AudioSource } from 'expo-audio';
import { ImpactFeedbackStyle } from 'expo-haptics';

export type SoundType = 'prep' | 'rep' | 'setEnd' | 'setEndBeep' | 'rest' | 'complete';

/**
 * Configurações dos sons.
 * Frequências em Hz, durações em ms.
 * Volume/amplitude controlado no generateWavBase64 (0.3 = 30%)
 * Aumentar amplitude no generateWavBase64 para sons mais altos
 */
export const SOUND_CONFIG = {
  prep: { frequency: 1000, duration: 100, type: 'sine' as const, amplitude: 0.35 },        // Preparação - agudo curto
  rep: { frequency: 1300, duration: 140, type: 'sine' as const, amplitude: 0.45 },         // Repetição - BEEP MAIS ALTO e claro (era 1200Hz, 0.3)
  setEnd: { frequency: 800, duration: 400, type: 'sine' as const, amplitude: 0.35 },       // Fim da série - grave mais longo
  setEndBeep: { frequency: 1600, duration: 250, type: 'sine' as const, amplitude: 0.4 },   // Bipe extra fim de série - bem agudo
  rest: { frequency: 500, duration: 120, type: 'sine' as const, amplitude: 0.35 },         // Descanso - MAIS GRAVE (era 600Hz) e um pouco mais alto/longo
  complete: { frequency: 1000, duration: 800, type: 'sine' as const, amplitude: 0.4 },     // Conclusão - longo e agudo
};

/**
 * Gera um arquivo WAV em memória (base64) para um tom simples.
 * Usa Web Audio API style synthesis.
 */
function generateWavBase64(frequency: number, durationMs: number, amplitude: number = 0.3, sampleRate: number = 44100): string {
  const numSamples = Math.floor(sampleRate * durationMs / 1000);
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  // RIFF header
  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeString(view, 8, 'WAVE');

  // fmt chunk
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);        // PCM
  view.setUint16(22, 1, true);        // 1 canal (mono)
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // byte rate
  view.setUint16(32, 2, true);        // block align
  view.setUint16(34, 16, true);       // bits per sample

  // data chunk
  writeString(view, 36, 'data');
  view.setUint32(40, numSamples * 2, true);

  // Samples - onda senoidal com envelope para evitar clicks
  const twoPi = Math.PI * 2;
  const attackSamples = Math.min(sampleRate * 0.01, numSamples * 0.1); // 10ms attack
  const releaseSamples = Math.min(sampleRate * 0.02, numSamples * 0.1); // 20ms release

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    let sample = Math.sin(twoPi * frequency * t);

    // Envelope ADSR simplificado (attack + release)
    if (i < attackSamples) {
      sample *= i / attackSamples;
    } else if (i > numSamples - releaseSamples) {
      sample *= (numSamples - i) / releaseSamples;
    }

    sample = Math.max(-1, Math.min(1, sample * amplitude));
    view.setInt16(44 + i * 2, sample * 32767, true);
  }

  // Converter para base64
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function writeString(view: DataView, offset: number, str: string): void {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}

/**
 * Classe para gerenciar sons do app.
 * Carrega sons sob demanda (lazy-load) na primeira reprodução.
 */
export class SoundManager {
  private players: Map<SoundType, AudioPlayer> = new Map();
  private audioModeConfigured = false;

  /**
   * Configura o modo de áudio global (executado uma vez).
   */
  private async ensureAudioMode(): Promise<void> {
    if (this.audioModeConfigured) return;
    try {
      await setAudioModeAsync({
        playsInSilentMode: true,
        shouldPlayInBackground: true,
        interruptionMode: 'doNotMix',
      } as AudioMode);
      this.audioModeConfigured = true;
    } catch (error) {
      console.warn('Falha ao configurar modo de áudio:', error);
    }
  }

  /**
   * Cria um player para um tipo de som específico (lazy-load).
   */
  private async getOrCreatePlayer(type: SoundType): Promise<AudioPlayer | null> {
    let player = this.players.get(type);
    if (player) return player;

    await this.ensureAudioMode();

    try {
      const config = SOUND_CONFIG[type];
      const base64 = generateWavBase64(config.frequency, config.duration, config.amplitude ?? 0.3);
      const uri = `data:audio/wav;base64,${base64}`;

      player = createAudioPlayer(uri as AudioSource, {
        isLooping: false,
        volume: 1.0,
      } as AudioPlayerOptions);

      this.players.set(type, player);
      return player;
    } catch (error) {
      console.warn(`Falha ao criar player para ${type}:`, error);
      return null;
    }
  }

  /**
   * Toca um som específico. Carrega o player na primeira vez.
   */
  async play(type: SoundType): Promise<void> {
    const player = await this.getOrCreatePlayer(type);
    if (!player) return;

    try {
      // Reposicionar no início e tocar
      await player.seekTo(0);
      player.play();
    } catch (error) {
      console.warn(`Falha ao tocar som ${type}:`, error);
    }
  }

  /**
   * Para todos os sons.
   */
  async stopAll(): Promise<void> {
    for (const player of this.players.values()) {
      try {
        player.pause();
        await player.seekTo(0);
      } catch {
        // Ignorar erros de parada
      }
    }
  }

  /**
   * Libera recursos.
   */
  async unloadAll(): Promise<void> {
    await this.stopAll();
    for (const player of this.players.values()) {
      try {
        player.remove();
      } catch {
        // Ignorar
      }
    }
    this.players.clear();
    this.audioModeConfigured = false;
  }
}

/**
 * Instância singleton do gerenciador de sons.
 */
export const soundManager = new SoundManager();

/**
 * Feedback háptico leve para interações.
 */
export async function triggerHaptic(style: ImpactFeedbackStyle = ImpactFeedbackStyle.Light): Promise<void> {
  try {
    const { impactAsync } = await import('expo-haptics');
    await impactAsync(style);
  } catch {
    // Ignorar se não disponível
  }
}

/**
 * Mapeia evento da timeline para tipo de som.
 */
export function getSoundTypeForEvent(eventType: string): SoundType {
  switch (eventType) {
    case 'prep_beep':
      return 'prep';
    case 'set_start_beep':
    case 'rep_beep':
      return 'rep';
    case 'set_end_beep':
      return 'setEndBeep';
    case 'set_end':
      return 'setEnd';
    case 'rest_beep':
      return 'rest';
    case 'workout_complete':
      return 'complete';
    default:
      return 'rep';
  }
}