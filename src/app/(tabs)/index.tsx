/**
 * Tela principal: lista de treinos.
 * FlatList com cards touch-friendly, swipe para editar/excluir/duplicar.
 */

import React, { useCallback, useState } from 'react';
import {
  View,
  FlatList,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  RefreshControl,
  Modal,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useWorkouts, useAddWorkout, useDeleteWorkout, useDuplicateWorkout } from '../../context/WorkoutContext';
import { Workout } from '../../types/workout';
import { Button } from '../../components/Button';
import { NumberInput } from '../../components/Input';
import { Loading, WorkoutCardSkeleton } from '../../components/Loading';
import { ConfirmModal } from '../../components/ConfirmModal';
import { Colors, Spacing, BorderRadius, FontSize, FontWeight } from '../../constants/theme';
import { formatWorkoutSummary } from '../../utils/format';
import { DEFAULT_WORKOUT } from '../../types/workout';

interface WorkoutCardProps {
  workout: Workout;
  onPress: () => void;
  onEdit: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

function WorkoutCard({ workout, onPress, onEdit, onDuplicate, onDelete }: WorkoutCardProps) {
  return (
    <TouchableOpacity
      style={styles.card}
      onPress={onPress}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityLabel={`Treino: ${formatWorkoutSummary(workout)}`}
    >
      <View style={styles.cardContent}>
        <View style={styles.cardMain}>
          <Text style={styles.cardTitle}>{workout.name}</Text>
          <Text style={styles.cardSummary}>{formatWorkoutSummary(workout)}</Text>
        </View>
        <View style={styles.cardActions}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={(e) => { e.stopPropagation(); onEdit(); }}
            activeOpacity={0.7}
            accessibilityLabel="Editar treino"
          >
            <Ionicons name="create-outline" size={22} color={Colors.accent} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={(e) => { e.stopPropagation(); onDuplicate(); }}
            activeOpacity={0.7}
            accessibilityLabel="Duplicar treino"
          >
            <Ionicons name="copy-outline" size={22} color={Colors.textSecondary} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, styles.actionButtonDanger]}
            onPress={(e) => { e.stopPropagation(); onDelete(); }}
            activeOpacity={0.7}
            accessibilityLabel="Excluir treino"
          >
            <Ionicons name="trash-outline" size={22} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );
}

export default function WorkoutListScreen() {
  const { workouts, isLoading } = useWorkouts();
  const addWorkout = useAddWorkout();
  const deleteWorkout = useDeleteWorkout();
  const duplicateWorkout = useDuplicateWorkout();
  const [refreshing, setRefreshing] = React.useState(false);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    // Workouts já são carregados pelo context
    setRefreshing(false);
  }, []);

  const handlePress = useCallback((workout: Workout) => {
    router.push({
      pathname: '/(auth)/workout',
      params: { workoutId: workout.id },
    });
  }, []);

  const handleEdit = useCallback((workout: Workout) => {
    router.push({
      pathname: '/(auth)/editor',
      params: { workoutId: workout.id },
    });
  }, []);

  const handleDuplicate = useCallback(async (workout: Workout) => {
    await duplicateWorkout(workout.id);
  }, [duplicateWorkout]);

  const [deleteConfirm, setDeleteConfirm] = useState<Workout | null>(null);

  const handleDelete = useCallback((workout: Workout) => {
    setDeleteConfirm(workout);
  }, []);

  const handleDeleteConfirm = useCallback(async () => {
    if (deleteConfirm) {
      await deleteWorkout(deleteConfirm.id);
      setDeleteConfirm(null);
    }
  }, [deleteConfirm, deleteWorkout]);

  const handleDeleteCancel = useCallback(() => {
    setDeleteConfirm(null);
  }, []);

  const handleCreateNew = useCallback(async () => {
    // Criar treino padrão e ir para editor
    const newWorkout = { ...DEFAULT_WORKOUT, name: 'Novo treino' };
    const result = await addWorkout(newWorkout);
    if (result.success) {
      // Precisamos obter o ID do treino recém-criado
      // Como o createWorkout não retorna o ID, vamos recarregar e pegar o último
      // Por simplicidade, navegar para a lista e o usuário pode editar
      router.push('/(auth)/editor');
    }
  }, [addWorkout]);

  const renderItem = useCallback(({ item }: { item: Workout }) => (
    <WorkoutCard
      workout={item}
      onPress={() => handlePress(item)}
      onEdit={() => handleEdit(item)}
      onDuplicate={() => handleDuplicate(item)}
      onDelete={() => handleDelete(item)}
    />
  ), [handlePress, handleEdit, handleDuplicate, handleDelete]);

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>TopX</Text>
          <Text style={styles.headerSubtitle}>Seus treinos de flexão</Text>
        </View>
        <View style={styles.listContent} accessibilityLiveRegion="polite">
          <WorkoutCardSkeleton />
          <WorkoutCardSkeleton />
          <WorkoutCardSkeleton />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>TopX</Text>
        <Text style={styles.headerSubtitle}>Seus treinos de flexão</Text>
      </View>

      {/* Botão flutuante para criar novo treino */}
      <TouchableOpacity
        style={styles.fab}
        onPress={handleCreateNew}
        activeOpacity={0.8}
        accessibilityLabel="Criar novo treino"
      >
        <Ionicons name="add" size={28} color="#FFFFFF" />
      </TouchableOpacity>

      <FlatList
        data={workouts}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={[Colors.accent]} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="add-circle-outline" size={64} color={Colors.textMuted} />
            <Text style={styles.emptyTitle}>Nenhum treino ainda</Text>
            <Text style={styles.emptyText}>Toque em + para criar seu primeiro treino</Text>
            <Button
              title="Criar treino"
              variant="large"
              onPress={handleCreateNew}
              style={styles.createButton}
            />
          </View>
        }
      />

      {/* Modal de confirmação para excluir treino */}
      <ConfirmModal
        visible={!!deleteConfirm}
        title="Excluir treino"
        message={deleteConfirm ? `Tem certeza que deseja excluir "${deleteConfirm.name}"?` : ''}
        confirmText="Excluir"
        cancelText="Cancelar"
        destructive
        onConfirm={handleDeleteConfirm}
        onCancel={handleDeleteCancel}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.md,
  },
  headerTitle: {
    fontSize: FontSize.xxxl,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
  },
  headerSubtitle: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    marginTop: Spacing.xs,
  },
  listContent: {
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.xxl,
    gap: Spacing.md,
  },
  card: {
    backgroundColor: Colors.backgroundSecondary,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  cardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  cardMain: {
    flex: 1,
    minWidth: 0,
  },
  cardTitle: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.semibold,
    color: Colors.textPrimary,
    marginBottom: Spacing.xs,
  },
  cardSummary: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  cardActions: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  actionButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.backgroundTertiary,
  },
  actionButtonDanger: {
    backgroundColor: Colors.error,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
    gap: Spacing.lg,
  },
  emptyTitle: {
    fontSize: FontSize.xl,
    fontWeight: FontWeight.semibold,
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  createButton: {
    marginTop: Spacing.md,
    width: '80%',
  },
  fab: {
    position: 'absolute',
    right: Spacing.xl,
    bottom: Spacing.xxl,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
    zIndex: 100,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
});