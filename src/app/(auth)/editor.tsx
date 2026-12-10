/**
 * Editor de treino: inputs numéricos grandes + botões Top 2/3/4/5.
 */

import React, { useState, useEffect, useCallback } from 'react';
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
import { Workout, ExerciseType, validateWorkout, DEFAULT_WORKOUT } from '../../types/workout';
import { Button } from '../../components/Button';
import { NumberInput } from '../../components/Input';
import { Colors, Spacing, BorderRadius, FontSize, FontWeight } from '../../constants/theme';

const TOP_PRESETS = [
  { label: 'Top 2', value: 2, color: '#4ECDC4' },
  { label: 'Top 3', value: 3, color: '#45B7D1' },
  { label: 'Top 4', value: 4, color: '#96CEB4' },
  { label: 'Top 5', value: 5, color: '#FFEAA7' },
];

export default function WorkoutEditorScreen() {
  const { workoutId } = useLocalSearchParams<{ workoutId?: string }>();
  const getWorkout = useGetWorkout();
  const updateWorkout = useUpdateWorkout();
  const createWorkout = useAddWorkout();

  // Initialize form state with defaults or loaded workout
  const [formData, setFormData] = useState<{
    name: string;
    exerciseType: ExerciseType;
    sets: number;
    repsPerSet: number;
    top: number;
    restSeconds: number;
    prepSeconds: number;
  }>(() => {
    if (workoutId) {
      const workout = getWorkout(workoutId);
      if (workout) {
        return {
          name: workout.name,
          exerciseType: workout.exerciseType || 'pushup',
          sets: workout.sets,
          repsPerSet: workout.repsPerSet,
          top: workout.top,
          restSeconds: workout.restSeconds,
          prepSeconds: workout.prepSeconds,
        };
      }
    }
    return {
      name: 'Novo treino',
      exerciseType: 'pushup',
      sets: DEFAULT_WORKOUT.sets,
      repsPerSet: DEFAULT_WORKOUT.repsPerSet,
      top: DEFAULT_WORKOUT.top,
      restSeconds: DEFAULT_WORKOUT.restSeconds,
      prepSeconds: DEFAULT_WORKOUT.prepSeconds,
    };
  });

  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof Workout, string>>>({});

  // Update form when workoutId changes (for editing different workouts)
  useEffect(() => {
    if (workoutId) {
      const workout = getWorkout(workoutId);
      if (workout) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setFormData({
          name: workout.name,
          exerciseType: workout.exerciseType || 'pushup',
          sets: workout.sets,
          repsPerSet: workout.repsPerSet,
          top: workout.top,
          restSeconds: workout.restSeconds,
          prepSeconds: workout.prepSeconds,
        });
      }
    }
  }, [workoutId, getWorkout]);

  const { name, exerciseType, sets, repsPerSet, top, restSeconds, prepSeconds } = formData;

  const updateForm = useCallback(<T extends keyof typeof formData>(field: T, value: (typeof formData)[T]) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setErrors(prev => ({ ...prev, [field]: undefined }));
  }, []);

  const validate = useCallback(() => {
    const workout: Workout = {
      id: workoutId || '',
      name,
      exerciseType,
      sets,
      repsPerSet,
      top,
      restSeconds,
      prepSeconds,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    const validationErrors = validateWorkout(workout);
    setErrors(validationErrors);
    return Object.keys(validationErrors).length === 0;
  }, [workoutId, name, exerciseType, sets, repsPerSet, top, restSeconds, prepSeconds]);

  const handleSave = useCallback(async () => {
    if (!validate()) return;

    setSaving(true);
    try {
      const workoutData = {
        name: name.trim(),
        exerciseType,
        sets,
        repsPerSet,
        top,
        restSeconds,
        prepSeconds,
      };

      if (workoutId) {
        await updateWorkout(workoutId, workoutData);
      } else {
        const result = await createWorkout(workoutData);
        if (!result.success) {
          Alert.alert('Erro', result.errors.join(', '));
          return;
        }
      }
      router.back();
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível salvar o treino');
    } finally {
      setSaving(false);
    }
  }, [workoutId, name, exerciseType, sets, repsPerSet, top, restSeconds, prepSeconds, validate, updateWorkout, createWorkout]);

  const handleTopSelect = useCallback((value: number) => {
    updateForm('top', value);
  }, [updateForm]);

  const handleNameChange = useCallback((text: string) => {
    updateForm('name', text);
  }, [updateForm]);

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
                placeholder="Meu treino de flexão"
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
              <TouchableOpacity
                style={[
                  styles.exerciseTypeButton,
                  exerciseType === 'pushup' && styles.exerciseTypeButtonActive,
                ]}
                onPress={() => updateForm('exerciseType', 'pushup')}
                accessibilityRole="button"
                accessibilityState={{ selected: exerciseType === 'pushup' }}
                accessibilityLabel="Flexão (sensor de proximidade)"
                accessibilityHint={exerciseType === 'pushup' ? 'Já selecionado' : 'Toque duas vezes para selecionar'}
              >
                <Ionicons name="flash" size={24} color={exerciseType === 'pushup' ? '#FFFFFF' : Colors.textPrimary} />
                <Text style={[
                  styles.exerciseTypeButtonText,
                  exerciseType === 'pushup' && { color: '#FFFFFF', fontWeight: FontWeight.bold },
                ]}>
                  Flexão
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.exerciseTypeButton,
                  exerciseType === 'manual-reps' && styles.exerciseTypeButtonActive,
                ]}
                onPress={() => updateForm('exerciseType', 'manual-reps')}
                accessibilityRole="button"
                accessibilityState={{ selected: exerciseType === 'manual-reps' }}
                accessibilityLabel="Contador manual (abdominal, barra, agachamento)"
                accessibilityHint={exerciseType === 'manual-reps' ? 'Já selecionado' : 'Toque duas vezes para selecionar'}
              >
                <Ionicons name="add-circle" size={24} color={exerciseType === 'manual-reps' ? '#FFFFFF' : Colors.textPrimary} />
                <Text style={[
                  styles.exerciseTypeButtonText,
                  exerciseType === 'manual-reps' && { color: '#FFFFFF', fontWeight: FontWeight.bold },
                ]}>
                  Contador manual
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Presets Top (apenas para flexão) */}
          {exerciseType === 'pushup' && (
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

          {/* Inputs numéricos */}
          <View style={styles.inputsGrid}>
            <NumberInput
              label="Séries"
              value={sets}
              onValueChange={v => updateForm('sets', v)}
              min={1}
              max={99}
              unit="séries"
              error={errors.sets}
              style={styles.inputItem}
              accessibilityLabel="Número de séries"
              accessibilityHint="Quantas séries você vai fazer. Valor atual: séries"
            />
            <NumberInput
              label="Repetições"
              value={repsPerSet}
              onValueChange={v => updateForm('repsPerSet', v)}
              min={1}
              max={99}
              unit="reps"
              error={errors.repsPerSet}
              style={styles.inputItem}
              accessibilityLabel="Repetições por série"
              accessibilityHint="Quantas repetições em cada série. Valor atual: repetições"
            />
            <NumberInput
              label="Descanso (s)"
              value={restSeconds}
              onValueChange={v => updateForm('restSeconds', v)}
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
              label="Preparação (s)"
              value={prepSeconds}
              onValueChange={v => updateForm('prepSeconds', v)}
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
          <View style={styles.previewCard}>
            <Text style={styles.previewTitle}>Preview</Text>
            <Text style={styles.previewText}>
              {sets} séries × {repsPerSet} reps · Top {top} · {restSeconds}s descanso
            </Text>
            <Text style={styles.previewText}>
              Preparação: {prepSeconds}s · Total estimado: ~{Math.round((sets * (repsPerSet * top + restSeconds + prepSeconds)) / 60)} min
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
});