/**
 * Editor de treino: modo, inputs numéricos grandes e, só na flexão, os botões Top 2/3/4/5.
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  StyleSheet,
  TouchableOpacity,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useUpdateWorkout, useGetWorkout, useAddWorkout } from '../../context/WorkoutContext';
import { Workout, ExerciseType, calculateTotalDuration, validateWorkout } from '../../types/workout';
import { Button } from '../../components/Button';
import { NumberInput } from '../../components/Input';
import { Colors, Spacing, BorderRadius, FontSize, FontWeight } from '../../constants/theme';
import { EXERCISE_MODES } from '../../constants/modes';
import { createEditorForm, editorFormToData, setEditorNumber, WorkoutNumbers } from '../../utils/editorForm';
import { formatDuration, formatWorkoutSummary } from '../../utils/format';
import { getWorkoutRoute } from '../../utils/workoutRoute';

const TOP_PRESETS = [
  { label: 'Top 2', value: 2, color: '#4ECDC4' },
  { label: 'Top 3', value: 3, color: '#45B7D1' },
  { label: 'Top 4', value: 4, color: '#96CEB4' },
  { label: 'Top 5', value: 5, color: '#FFEAA7' },
];

const MODE_OPTIONS: { type: ExerciseType; icon: React.ComponentProps<typeof Ionicons>['name'] }[] = [
  { type: 'pushup', icon: 'flash' },
  { type: 'manual-reps', icon: 'barbell' },
];

export default function WorkoutEditorScreen() {
  const { workoutId } = useLocalSearchParams<{ workoutId?: string }>();
  const getWorkout = useGetWorkout();
  const updateWorkout = useUpdateWorkout();
  const createWorkout = useAddWorkout();

  const [form, setForm] = useState(() => createEditorForm(workoutId ? getWorkout(workoutId) : undefined));
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof Workout, string>>>({});

  // Treino já carregado no formulário. Recarregar a cada mudança do contexto
  // apagaria o que está sendo digitado.
  const loadedId = useRef(workoutId && getWorkout(workoutId) ? workoutId : undefined);

  useEffect(() => {
    if (!workoutId || loadedId.current === workoutId) return;
    const workout = getWorkout(workoutId);
    if (workout) {
      loadedId.current = workoutId;
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setForm(createEditorForm(workout));
    }
  }, [workoutId, getWorkout]);

  const { name, exerciseType } = form;
  const numbers = form.drafts[exerciseType];
  const { sets, repsPerSet, top, restSeconds, prepSeconds } = numbers;
  const isPushup = exerciseType === 'pushup';
  const mode = EXERCISE_MODES[exerciseType];

  const updateNumber = useCallback((field: keyof WorkoutNumbers, value: number) => {
    setForm(prev => setEditorNumber(prev, field, value));
    setErrors(prev => ({ ...prev, [field]: undefined }));
  }, []);

  const handleModeSelect = useCallback((next: ExerciseType) => {
    setForm(prev => ({ ...prev, exerciseType: next }));
    setErrors({});
  }, []);

  const handleSave = useCallback(async () => {
    const data = editorFormToData(form);
    const validationErrors = validateWorkout(data);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setSaving(true);
    try {
      if (workoutId) {
        const result = await updateWorkout(workoutId, data);
        if (result.success) router.back();
        else Alert.alert('Erro', result.errors.join(', '));
        return;
      }
      const result = await createWorkout(data);
      if (result.success && result.id) {
        // replace: ao sair do treino, volta para a lista e não para o editor
        router.replace(getWorkoutRoute({ id: result.id, exerciseType: data.exerciseType }, { startNow: true }));
      } else {
        Alert.alert('Erro', result.errors.join(', '));
      }
    } catch {
      Alert.alert('Erro', 'Não foi possível salvar o treino');
    } finally {
      setSaving(false);
    }
  }, [workoutId, form, updateWorkout, createWorkout]);

  const handleTopSelect = useCallback((value: number) => {
    updateNumber('top', value);
  }, [updateNumber]);

  const handleNameChange = useCallback((text: string) => {
    setForm(prev => ({ ...prev, name: text }));
    setErrors(prev => ({ ...prev, name: undefined }));
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
        keyboardVerticalOffset={0}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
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
            <Text style={styles.headerTitle}>{workoutId ? 'Editar treino' : 'Novo treino'}</Text>
            <View style={styles.headerSpacer} />
          </View>

          {/* Nome do treino */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Nome</Text>
            <View style={[styles.nameInputWrapper, { borderColor: errors.name ? Colors.error : Colors.border }]}>
              <TextInput
                style={styles.nameInput}
                value={name}
                onChangeText={handleNameChange}
                placeholder={mode.namePlaceholder}
                placeholderTextColor={Colors.textMuted}
                maxLength={30}
                autoCapitalize="words"
                autoCorrect={false}
                accessibilityLabel="Nome do treino"
                accessibilityHint="Digite o nome do seu treino"
                testID="workout-name-input"
              />
            </View>
            {errors.name && (
              <Text style={styles.errorText} accessibilityLiveRegion="polite">{errors.name}</Text>
            )}
          </View>

          {/* Tipo de exercício */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Tipo de exercício</Text>
            <View style={styles.exerciseTypeSelector}>
              {MODE_OPTIONS.map(({ type, icon }) => {
                const selected = exerciseType === type;
                return (
                  <TouchableOpacity
                    key={type}
                    style={[styles.exerciseTypeButton, selected && styles.exerciseTypeButtonActive]}
                    onPress={() => handleModeSelect(type)}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    accessibilityLabel={EXERCISE_MODES[type].accessibilityLabel}
                    accessibilityHint={selected ? 'Já selecionado' : 'Toque duas vezes para selecionar'}
                    testID={`mode-${type}`}
                  >
                    <Ionicons name={icon} size={24} color={selected ? '#000000' : Colors.textPrimary} />
                    <Text style={[styles.exerciseTypeButtonText, selected && styles.exerciseTypeButtonTextActive]}>
                      {EXERCISE_MODES[type].label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <Text style={styles.modeHint}>{mode.hint}</Text>
          </View>

          {/* Presets Top (apenas para flexão) */}
          {isPushup && (
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>Top</Text>
            <View style={styles.presetRow}>
              {TOP_PRESETS.map((preset) => (
                <TouchableOpacity
                  key={preset.value}
                  style={[
                    styles.presetButton,
                    top === preset.value && styles.presetButtonActive,
                    { borderColor: preset.color },
                  ]}
                  onPress={() => handleTopSelect(preset.value)}
                  activeOpacity={0.8}
                  accessibilityRole="button"
                  accessibilityState={{ selected: top === preset.value }}
                  accessibilityLabel={`${preset.label}${top === preset.value ? ', selecionado' : ''}`}
                  accessibilityHint={top === preset.value ? 'Já selecionado' : 'Toque duas vezes para selecionar'}
                >
                  <Text style={[
                    styles.presetButtonText,
                    top === preset.value && { color: '#000000', fontWeight: FontWeight.bold },
                    { color: top === preset.value ? '#000000' : preset.color },
                  ]}>
                    {preset.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            {errors.top && <Text style={styles.errorText}>{errors.top}</Text>}
            </View>
          )}

          {/* Inputs numéricos: a key por modo descarta o texto em edição ao trocar */}
          <View style={styles.inputsGrid}>
            <NumberInput
              key={`${exerciseType}-sets`}
              testID="sets-input"
              label="Séries"
              value={sets}
              onValueChange={v => updateNumber('sets', v)}
              min={1}
              max={100}
              unit="séries"
              error={errors.sets}
              style={styles.inputItem}
              accessibilityLabel="Número de séries"
              accessibilityHint="Quantas séries você vai fazer. Valor atual: séries"
            />
            <NumberInput
              key={`${exerciseType}-reps`}
              testID="reps-input"
              label="Repetições"
              value={repsPerSet}
              onValueChange={v => updateNumber('repsPerSet', v)}
              min={1}
              max={100}
              unit="reps"
              error={errors.repsPerSet}
              style={styles.inputItem}
              accessibilityLabel="Repetições por série"
              accessibilityHint="Quantas repetições em cada série. Valor atual: repetições"
            />
            <NumberInput
              key={`${exerciseType}-rest`}
              testID="rest-input"
              label="Descanso (s)"
              value={restSeconds}
              onValueChange={v => updateNumber('restSeconds', v)}
              min={0}
              max={300}
              step={5}
              unit="segundos"
              error={errors.restSeconds}
              style={styles.inputItem}
              accessibilityLabel="Tempo de descanso entre séries"
              accessibilityHint="Segundos de descanso. Zero para pular descanso. Valor atual: segundos"
            />
            <NumberInput
              key={`${exerciseType}-prep`}
              testID="prep-input"
              label="Preparação (s)"
              value={prepSeconds}
              onValueChange={v => updateNumber('prepSeconds', v)}
              min={0}
              max={60}
              step={5}
              unit="segundos"
              error={errors.prepSeconds}
              style={styles.inputItem}
              accessibilityLabel="Tempo de preparação"
              accessibilityHint="Segundos antes de começar a primeira série. Valor atual: segundos"
            />
          </View>

          {/* Preview do treino */}
          <View style={styles.previewCard} testID="workout-preview">
            <Text style={styles.previewTitle}>Preview</Text>
            <Text style={styles.previewText}>
              {formatWorkoutSummary({ exerciseType, ...numbers })}
            </Text>
            <Text style={styles.previewText}>
              Preparação: {prepSeconds}s · {isPushup
                ? `Total estimado: ~${Math.max(1, Math.round(calculateTotalDuration(numbers) / 60))} min`
                : `Descanso total: ${formatDuration(Math.max(0, sets - 1) * restSeconds * 1000)}`}
            </Text>
          </View>

          {/* Botões de ação */}
          <View style={styles.actionButtons}>
            <Button
              title={workoutId ? 'Salvar alterações' : 'Criar e começar'}
              variant="large"
              onPress={handleSave}
              disabled={saving}
              loading={saving}
              style={styles.saveButton}
            />
            {workoutId && (
              <Button
                title="Cancelar"
                variant="ghost"
                onPress={() => router.back()}
                disabled={saving}
                style={styles.cancelButton}
              />
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}


const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.xxl,
    gap: Spacing.xl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    gap: Spacing.md,
  },
  backButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  headerSpacer: {
    width: 44,
  },
  section: {
    gap: Spacing.md,
  },
  sectionLabel: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.medium,
    color: Colors.textSecondary,
    marginBottom: Spacing.xs,
  },
  nameInputWrapper: {
    backgroundColor: Colors.backgroundSecondary,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  nameInput: {
    height: 56,
    fontSize: FontSize.lg,
    color: Colors.textPrimary,
    paddingHorizontal: Spacing.md,
  },
  presetRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    flexWrap: 'wrap',
  },
  presetButton: {
    flex: 1,
    minWidth: 70,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: BorderRadius.lg,
    borderWidth: 2,
    backgroundColor: Colors.backgroundSecondary,
  },
  presetButtonActive: {
    backgroundColor: Colors.accent,
    borderWidth: 0,
  },
  presetButtonText: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
  },
  inputsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  inputItem: {
    flex: 1,
    minWidth: '45%',
  },
  previewCard: {
    backgroundColor: Colors.backgroundSecondary,
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.xs,
  },
  previewTitle: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.medium,
    color: Colors.textSecondary,
    marginBottom: Spacing.xs,
  },
  previewText: {
    fontSize: FontSize.md,
    color: Colors.textPrimary,
  },
  actionButtons: {
    gap: Spacing.md,
    marginTop: Spacing.lg,
  },
  saveButton: {
    marginBottom: Spacing.md,
  },
  cancelButton: {
    marginBottom: Spacing.md,
  },
  errorText: {
    fontSize: FontSize.xs,
    color: Colors.error,
  },
  exerciseTypeSelector: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  exerciseTypeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    height: 56,
    borderRadius: BorderRadius.lg,
    borderWidth: 2,
    borderColor: Colors.border,
    backgroundColor: Colors.backgroundSecondary,
  },
  exerciseTypeButtonActive: {
    backgroundColor: Colors.accent,
    borderColor: Colors.accent,
    borderWidth: 0,
  },
  exerciseTypeButtonText: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
    color: Colors.textPrimary,
  },
  exerciseTypeButtonTextActive: {
    color: '#000000',
    fontWeight: FontWeight.bold,
  },
  modeHint: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
});
