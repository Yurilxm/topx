/**
 * Tema do TopX - modo escuro por padrão, design limpo.
 */

export const Colors = {
  // Background
  background: '#000000',
  backgroundSecondary: '#111111',
  backgroundTertiary: '#1a1a1a',

  // Text
  textPrimary: '#ffffff',
  textSecondary: '#aaaaaa',
  textMuted: '#666666',

  // Accent
  accent: '#00d4aa',        // Verde menta - cor principal
  accentDark: '#00b38f',
  accentLight: '#33e8c4',

  // Phase colors
  phasePrep: '#ffcc00',     // Amarelo - preparação
  phaseWork: '#00d4aa',     // Verde - flexão
  phaseRest: '#3b82f6',     // Azul - descanso
  phaseComplete: '#8b5cf6', // Roxo - completo

  // Alerts
  error: '#ff4444',
  warning: '#ffaa00',
  success: '#00d4aa',

  // Borders
  border: '#333333',
  borderLight: '#444444',

  // Overlay
  overlay: 'rgba(0, 0, 0, 0.7)',
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const BorderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
};

export const FontSize = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 24,
  xxl: 32,
  xxxl: 48,
  huge: 72,
  massive: 120,
};

export const FontWeight = {
  normal: '400' as const,
  medium: '500' as const,
  semibold: '600' as const,
  bold: '700' as const,
};

export const Shadow = {
  small: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  medium: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
};

export const PhaseConfig = {
  preparing: {
    label: 'Preparação',
    color: '#4ECDC4',
    icon: 'timer-outline',
    emoji: '⏱',
  },
  working: {
    label: 'Flexões',
    color: '#FF6B6B',
    icon: 'flash-outline',
    emoji: '💪',
  },
  resting: {
    label: 'Descanso',
    color: '#45B7D1',
    icon: 'moon-outline',
    emoji: '☕',
  },
  completed: {
    label: 'Concluído',
    color: '#96CEB4',
    icon: 'checkmark-circle-outline',
    emoji: '🏆',
  },
} as const;

export type PhaseKey = keyof typeof PhaseConfig;

// Cores das fases para uso direto (compatibilidade)
export const PhaseColors = {
  preparing: PhaseConfig.preparing.color,
  working: PhaseConfig.working.color,
  resting: PhaseConfig.resting.color,
  completed: PhaseConfig.completed.color,
} as const;