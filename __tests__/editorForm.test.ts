/**
 * Troca de modo no formulário do editor.
 */

import { createEditorForm, editorFormToData, setEditorNumber } from '../src/utils/editorForm';
import { calculateTotalDuration, createDefaultWorkout, DEFAULT_WORKOUT, NO_TOP, normalizeWorkoutMode } from '../src/types/workout';
import { formatWorkoutSummary } from '../src/utils/format';
import { getWorkoutRoute } from '../src/utils/workoutRoute';

describe('formulário do editor', () => {
  it('não leva números de um modo para o outro e recupera ao voltar', () => {
    let form = createEditorForm();
    form = setEditorNumber(form, 'top', 5);
    form = setEditorNumber(form, 'sets', 15);

    form = { ...form, exerciseType: 'manual-reps' };
    expect(editorFormToData(form)).toMatchObject({ sets: 3, repsPerSet: 10, top: NO_TOP, restSeconds: 60 });

    form = setEditorNumber(form, 'sets', 6);
    form = { ...form, exerciseType: 'pushup' };
    expect(editorFormToData(form)).toMatchObject({ sets: 15, top: 5 });
  });

  it('um treino de séries aberto como flexão recebe um Top válido', () => {
    const form = createEditorForm(createDefaultWorkout('manual-reps'));
    expect(editorFormToData({ ...form, exerciseType: 'pushup' }).top).toBe(DEFAULT_WORKOUT.top);
  });

  it('remove espaços em volta do nome', () => {
    expect(editorFormToData({ ...createEditorForm(), name: '  Barra ' }).name).toBe('Barra');
  });
});

describe('modelo por modo', () => {
  it('normaliza o top conforme o modo', () => {
    expect(normalizeWorkoutMode({ ...DEFAULT_WORKOUT, exerciseType: 'manual-reps', top: 4 }).top).toBe(NO_TOP);
    expect(normalizeWorkoutMode({ ...DEFAULT_WORKOUT, top: NO_TOP }).top).toBe(DEFAULT_WORKOUT.top);
    expect(normalizeWorkoutMode({ ...DEFAULT_WORKOUT, top: 1 }).top).toBe(1);
  });

  it('resume séries livres sem citar Top', () => {
    const summary = formatWorkoutSummary({ exerciseType: 'manual-reps', sets: 1, repsPerSet: 8, top: 4, restSeconds: 60 });
    expect(summary).toBe('1 série × 8 rep · 60s descanso');
  });

  it('duração conta a preparação uma vez e o descanso só entre séries', () => {
    // 10 + 20×(10×2) + 19×30
    expect(calculateTotalDuration(DEFAULT_WORKOUT)).toBe(980);
    expect(calculateTotalDuration(createDefaultWorkout('manual-reps'))).toBe(10 + 2 * 60);
  });

  it('escolhe a tela de treino pelo modo', () => {
    expect(getWorkoutRoute({ id: 'a', exerciseType: 'pushup' }).pathname).toBe('/(auth)/workout');
    expect(getWorkoutRoute({ id: 'a', exerciseType: 'manual-reps' }).pathname).toBe('/(auth)/workout-manual');
  });
});
