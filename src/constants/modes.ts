/**
 * Textos dos modos de treino. O identificador salvo ('manual-reps') é o
 * original e não muda, para continuar lendo os treinos já gravados.
 */

import type { ExerciseType } from '../types/workout';

export const EXERCISE_MODES = {
  pushup: {
    label: 'Flexão',
    hint: 'Uma flexão a cada bipe, no ritmo do Top.',
    accessibilityLabel: 'Flexão, uma repetição a cada bipe',
    namePlaceholder: 'Meu treino de flexão',
  },
  'manual-reps': {
    label: 'Séries livres',
    hint: 'Barra, abdominal, agachamento… no seu ritmo, com descanso cronometrado.',
    accessibilityLabel: 'Séries livres: barra, abdominal, agachamento e outros',
    namePlaceholder: 'Ex.: Barra fixa',
  },
} as const satisfies Record<ExerciseType, Record<string, string>>;
