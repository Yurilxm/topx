/**
 * Estado do editor de treino. Cada modo tem os próprios números: trocar de modo
 * nunca leva valores de um para o outro, e voltar recupera o que foi digitado.
 */

import { DEFAULT_SERIES_WORKOUT, DEFAULT_WORKOUT, ExerciseType, Workout } from '../types/workout';

export type WorkoutNumbers = Pick<Workout, 'sets' | 'repsPerSet' | 'top' | 'restSeconds' | 'prepSeconds'>;

export interface EditorForm {
  name: string;
  exerciseType: ExerciseType;
  drafts: Record<ExerciseType, WorkoutNumbers>;
}

function pickNumbers({ sets, repsPerSet, top, restSeconds, prepSeconds }: WorkoutNumbers): WorkoutNumbers {
  return { sets, repsPerSet, top, restSeconds, prepSeconds };
}

export function createEditorForm(workout?: Workout): EditorForm {
  const form: EditorForm = {
    name: workout?.name ?? 'Novo treino',
    exerciseType: workout?.exerciseType ?? 'pushup',
    drafts: {
      pushup: pickNumbers(DEFAULT_WORKOUT),
      'manual-reps': pickNumbers(DEFAULT_SERIES_WORKOUT),
    },
  };
  if (workout) {
    form.drafts[form.exerciseType] = pickNumbers(workout);
  }
  return form;
}

export function setEditorNumber(form: EditorForm, field: keyof WorkoutNumbers, value: number): EditorForm {
  return {
    ...form,
    drafts: {
      ...form.drafts,
      [form.exerciseType]: { ...form.drafts[form.exerciseType], [field]: value },
    },
  };
}

export function editorFormToData(form: EditorForm) {
  return {
    name: form.name.trim(),
    exerciseType: form.exerciseType,
    ...form.drafts[form.exerciseType],
  };
}
