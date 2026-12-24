/**
 * Tela de configurações.
 */

import React, { useState } from 'react';
import {
  Alert,
  View,
  Text,
  ScrollView,
  Switch,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useWorkouts, useResetWorkouts } from '../../context/WorkoutContext';
import { useSettings } from '../../hooks/useSettings';
import { ConfirmModal } from '../../components/ConfirmModal';
import { Colors, Spacing, BorderRadius, FontSize, FontWeight } from '../../constants/theme';

export default function SettingsScreen() {
  const { workouts } = useWorkouts();
  const resetWorkouts = useResetWorkouts();
  const { haptics, sounds, keepAwake, autoStart, setHaptics, setSounds, setKeepAwake, setAutoStart } = useSettings();
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [showResetSuccess, setShowResetSuccess] = useState(false);

  const handleResetData = () => {
    setShowResetConfirm(true);
  };

  const handleResetConfirm = async () => {
    try {
      await resetWorkouts();
      setShowResetConfirm(false);
      setShowResetSuccess(true);
    } catch (error) {
      console.warn('Erro ao resetar:', error);
      setShowResetConfirm(false);
      Alert.alert('Erro', 'Não foi possível resetar os dados');
    }
  };

  const handleResetCancel = () => {
    setShowResetConfirm(false);
  };

  const handleResetSuccessOk = () => {
    setShowResetSuccess(false);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Ajustes</Text>
          <Text style={styles.headerSubtitle}>Personalize sua experiência</Text>
        </View>

        {/* Áudio e Feedback */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Áudio e Feedback</Text>
          <SettingRow
            title="Sons do timer"
            subtitle="Bipes para preparação, repetições e descanso"
            value={sounds}
            onChange={setSounds}
            icon="volume-high"
            iconColor="#FF6B6B"
          />
          <SettingRow
            title="Vibração háptica"
            subtitle="Feedback tátil nos bipes e transições"
            value={haptics}
            onChange={setHaptics}
            icon="radio"
            iconColor="#4ECDC4"
          />
        </View>

        {/* Comportamento */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Comportamento</Text>
          <SettingRow
            title="Manter tela acordada"
            subtitle="Evita que a tela apague durante o treino"
            value={keepAwake}
            onChange={setKeepAwake}
            icon="sunny"
            iconColor="#FFD700"
          />
          <SettingRow
            title="Início automático"
            subtitle="Começa o treino automaticamente ao abrir"
            value={autoStart}
            onChange={setAutoStart}
            icon="play-circle"
            iconColor="#96CEB4"
          />
        </View>

        {/* Dados */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Dados</Text>
          <SettingRow
            title="Treinos salvos"
            subtitle={`${workouts.length} treino${workouts.length !== 1 ? 's' : ''} armazenado${workouts.length !== 1 ? 's' : ''}`}
            value={false}
            onChange={() => {}}
            icon="list"
            iconColor="#45B7D1"
            showSwitch={false}
            onPress={() => router.push('/(tabs)')}
          />
          <SettingRow
            title="Resetar todos os dados"
            subtitle="Exclui treinos e histórico permanentemente"
            value={false}
            onChange={() => {}}
            icon="trash"
            iconColor={Colors.error}
            showSwitch={false}
            destructive
            onPress={handleResetData}
          />
        </View>

        {/* Sobre */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Sobre</Text>
          <SettingRow
            title="Versão"
            subtitle="1.0.0"
            value={false}
            onChange={() => {}}
            icon="information-circle"
            iconColor={Colors.textMuted}
            showSwitch={false}
          />
          <SettingRow
            title="Privacidade"
            subtitle="Seus dados ficam apenas no seu dispositivo"
            value={false}
            onChange={() => {}}
            icon="shield-checkmark"
            iconColor={Colors.success}
            showSwitch={false}
          />
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            TopX — Flexões no Top e séries livres
          </Text>
          <Text style={styles.footerVersion}>
            Feito com Expo + React Native
          </Text>
        </View>
      </ScrollView>

      {/* Modal de confirmação para resetar dados */}
      <ConfirmModal
        visible={showResetConfirm}
        title="Resetar todos os dados"
        message="Isso excluirá todos os seus treinos e histórico. Esta ação não pode ser desfeita."
        confirmText="Resetar"
        cancelText="Cancelar"
        destructive
        onConfirm={handleResetConfirm}
        onCancel={handleResetCancel}
      />

      {/* Modal de sucesso após reset */}
      <ConfirmModal
        visible={showResetSuccess}
        title="Concluído"
        message="Todos os dados foram resetados."
        confirmText="OK"
        onConfirm={handleResetSuccessOk}
        onCancel={handleResetSuccessOk}
        showCancel={false}
      />
    </SafeAreaView>
  );
}

interface SettingRowProps {
  title: string;
  subtitle: string;
  value: boolean;
  onChange: (value: boolean) => void;
  icon: string; // Ionicons name
  iconColor: string;
  showSwitch?: boolean;
  destructive?: boolean;
  onPress?: () => void;
}

function SettingRow({
  title,
  subtitle,
  value,
  onChange,
  icon,
  iconColor,
  showSwitch = true,
  destructive = false,
  onPress,
}: SettingRowProps) {
  const accessibilityLabel = `${title}. ${subtitle}. ${value ? 'Ativado' : 'Desativado'}`;

  return (
    <TouchableOpacity
      style={[
        styles.settingRow,
        destructive && styles.settingRowDestructive,
      ]}
      onPress={showSwitch ? () => onChange(!value) : onPress}
      activeOpacity={0.7}
      accessibilityRole={showSwitch ? 'switch' : 'button'}
      accessibilityState={showSwitch ? { checked: value } : undefined}
      accessibilityLabel={showSwitch ? accessibilityLabel : undefined}
      accessibilityHint={showSwitch ? 'Toque duas vezes para alternar' : undefined}
    >
      <View style={[styles.iconWrapper, { backgroundColor: `${iconColor}20` }]} importantForAccessibility="no">
        <Ionicons name={icon as any} size={24} color={iconColor} />
      </View>
      <View style={styles.textContent}>
        <Text style={[styles.settingTitle, destructive && styles.settingTitleDestructive]}>{title}</Text>
        <Text style={styles.settingSubtitle}>{subtitle}</Text>
      </View>
      {showSwitch && (
        <Switch
          value={value}
          onValueChange={onChange}
          trackColor={{ false: Colors.border, true: Colors.accent }}
          thumbColor={value ? Colors.accent : Colors.textMuted}
          accessibilityLabel={title}
          accessibilityHint={`Atualmente ${value ? 'ativado' : 'desativado'}. Toque duas vezes para alterar.`}
        />
      )}
      {!showSwitch && !destructive && (
        <Ionicons name="chevron-forward" size={20} color={Colors.textMuted} importantForAccessibility="no" />
      )}
      {destructive && !showSwitch && (
        <Ionicons name="trash" size={20} color={Colors.error} importantForAccessibility="no" />
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.xxl,
    gap: Spacing.xl,
  },
  header: {
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.md,
    paddingHorizontal: Spacing.md,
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
  section: {
    backgroundColor: Colors.backgroundSecondary,
    borderRadius: BorderRadius.xl,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.sm,
  },
  sectionTitle: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.textSecondary,
    marginBottom: Spacing.sm,
    paddingHorizontal: Spacing.sm,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.sm,
    gap: Spacing.md,
    borderRadius: BorderRadius.lg,
  },
  settingRowDestructive: {
    backgroundColor: Colors.backgroundTertiary,
    borderWidth: 1,
    borderColor: Colors.error,
  },
  iconWrapper: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textContent: {
    flex: 1,
    gap: Spacing.xs,
  },
  settingTitle: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.medium,
    color: Colors.textPrimary,
  },
  settingTitleDestructive: {
    color: Colors.error,
  },
  settingSubtitle: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  footer: {
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.xl,
    alignItems: 'center',
    gap: Spacing.xs,
  },
  footerText: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
  },
  footerVersion: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
  },
});